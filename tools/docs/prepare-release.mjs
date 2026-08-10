import {
  cp,
  mkdir,
  readFile,
  readdir,
  stat,
  writeFile,
} from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { format } from 'prettier';

const workspaceRoot = resolve(import.meta.dirname, '../..');
const version = process.argv[2];

if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error('Usage: npm run docs:prepare-release -- <semver>');
  process.exit(1);
}

const [major, minor] = version.split('.');
const docsVersion = `${major}.${minor}`;
const libraryDocsRoot = resolve(
  workspaceRoot,
  'libs/media-playback-framework/docs',
);
const nextDirectory = resolve(libraryDocsRoot, 'next');
const targetDirectory = resolve(libraryDocsRoot, `v${docsVersion}`);
const docsConfigPath = resolve(workspaceRoot, 'docs.json');

if (await pathExists(targetDirectory)) {
  console.error(
    `libs/media-playback-framework/docs/v${docsVersion} already exists. Released documentation is immutable.`,
  );
  process.exit(1);
}

await mkdir(targetDirectory, { recursive: true });
await cp(nextDirectory, targetDirectory, { recursive: true });
await finalizeSnapshot(targetDirectory);

const generator = spawnSync(
  process.execPath,
  [
    resolve(workspaceRoot, 'tools/docs/generate-api-docs.mjs'),
    '--output',
    `libs/media-playback-framework/docs/v${docsVersion}/reference/controller.mdx`,
    '--version',
    docsVersion,
  ],
  { cwd: workspaceRoot, encoding: 'utf8' },
);

process.stdout.write(generator.stdout ?? '');
process.stderr.write(generator.stderr ?? '');
if (generator.status !== 0) process.exit(generator.status ?? 1);

const docsConfig = JSON.parse(await readFile(docsConfigPath, 'utf8'));
const playbackTab = docsConfig.navigation.tabs.find((tab) =>
  Array.isArray(tab.versions),
);

if (!playbackTab?.versions) {
  throw new Error('Could not find versioned playback navigation in docs.json.');
}

for (const entry of playbackTab.versions) {
  delete entry.default;
  if (entry.tag === 'Latest') delete entry.tag;
}

const newVersion = {
  version: docsVersion,
  tag: 'Latest',
  default: true,
  groups: [
    {
      group: 'Get started',
      pages: [
        `libs/media-playback-framework/docs/v${docsVersion}/introduction`,
        `libs/media-playback-framework/docs/v${docsVersion}/quickstart`,
      ],
    },
    {
      group: 'Guides',
      pages: [
        `libs/media-playback-framework/docs/v${docsVersion}/guides/observe-playback`,
      ],
    },
    {
      group: 'Reference',
      pages: [
        `libs/media-playback-framework/docs/v${docsVersion}/reference/controller`,
      ],
    },
    {
      group: 'Contributing',
      pages: ['docs/contributing'],
    },
  ],
};

const nextIndex = playbackTab.versions.findIndex(
  (entry) => entry.version === 'Next',
);
playbackTab.versions.splice(nextIndex + 1, 0, newVersion);

await writeFile(
  docsConfigPath,
  await format(JSON.stringify(docsConfig), { parser: 'json' }),
);

console.log(`Prepared immutable documentation snapshot v${docsVersion}.`);
console.log(
  `Next: review the diff, validate docs, then release ${version} with Nx.`,
);

async function pathExists(path) {
  try {
    await stat(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function finalizeSnapshot(directory) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await finalizeSnapshot(path);
      continue;
    }
    if (!entry.name.endsWith('.mdx')) continue;

    let contents = await readFile(path, 'utf8');
    contents = contents.replaceAll(
      '/libs/media-playback-framework/docs/next/',
      `/libs/media-playback-framework/docs/v${docsVersion}/`,
    );

    if (entry.name === 'introduction.mdx') {
      contents = replaceRequired(
        contents,
        'description: Preview the next Media Playback Framework API.',
        `description: Documentation for Media Playback Framework ${docsVersion}.`,
      );
      contents = replaceRequired(
        contents,
        '# Media Playback Framework — Next',
        `# Media Playback Framework ${docsVersion}`,
      );
      contents = replaceRequired(
        contents,
        'This section documents changes being prepared for the next release of\n`@mintlify-example/media-playback-framework`.',
        `This section documents ${docsVersion} of \`@mintlify-example/media-playback-framework\`.`,
      );
      contents = replaceRequired(
        contents,
        'Try the API currently under development.',
        `Install and use the ${docsVersion} API.`,
      );
      contents = replaceRequired(
        contents,
        '<Warning>\n  Next documentation may change before release. Select the latest numbered\n  version when building production applications.\n</Warning>',
        `<Info>\n  You are reading the immutable ${docsVersion} documentation snapshot.\n</Info>`,
      );
    }

    if (entry.name === 'quickstart.mdx') {
      contents = replaceRequired(
        contents,
        'description: Use the Media Playback Framework API currently under development.',
        `description: Install and use Media Playback Framework ${docsVersion}.`,
      );
      contents = replaceRequired(
        contents,
        '## Install from the workspace\n\nUntil the next version is published, build and consume the package from this Nx\nworkspace.\n\n```bash\nnpx nx build media-playback-framework\n```',
        `## Install\n\n\`\`\`bash\nnpm install @mintlify-example/media-playback-framework@${version}\n\`\`\``,
      );
    }

    await writeFile(path, contents);
  }
}

function replaceRequired(contents, search, replacement) {
  if (!contents.includes(search)) {
    throw new Error(
      `Could not finalize documentation; missing text: ${search}`,
    );
  }
  return contents.replace(search, replacement);
}
