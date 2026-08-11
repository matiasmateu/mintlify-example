import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cp,
  lstat,
  mkdir,
  readFile,
  readdir,
  stat,
  writeFile,
} from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { format } from 'prettier';

const workspaceRoot = resolve(import.meta.dirname, '../..');
const allowedOutputRoot = resolve(workspaceRoot, '.tmp/docs-export');
const options = parseArguments(process.argv.slice(2));
const version = options.version;

if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error(`Invalid package version: ${version}`);
}

const [major, minor] = version.split('.');
const docsVersion = `${major}.${minor}`;
const outputRoot = resolve(workspaceRoot, options.output ?? '.tmp/docs-export');

assertInside(outputRoot, allowedOutputRoot, 'output directory');

const nextDirectory = resolve(
  workspaceRoot,
  'libs/media-playback-framework/docs/next',
);
const relativeReleaseDirectory = `libs/media-playback-framework/docs/v${docsVersion}`;
const targetDirectory = resolve(outputRoot, relativeReleaseDirectory);

if (await pathExists(targetDirectory)) {
  throw new Error(
    `${relative(workspaceRoot, targetDirectory)} already exists. Release exports never overwrite existing output.`,
  );
}

await validateSourceTree(nextDirectory);
await mkdir(dirname(targetDirectory), { recursive: true });
await cp(nextDirectory, targetDirectory, {
  recursive: true,
  errorOnExist: true,
  force: false,
});
await finalizeSnapshot(targetDirectory);

const generatedReference = resolve(targetDirectory, 'reference/controller.mdx');
const generator = spawnSync(
  process.execPath,
  [
    resolve(workspaceRoot, 'tools/docs/generate-api-docs.mjs'),
    '--output',
    generatedReference,
    '--version',
    docsVersion,
  ],
  { cwd: workspaceRoot, encoding: 'utf8' },
);

process.stdout.write(generator.stdout ?? '');
process.stderr.write(generator.stderr ?? '');
if (generator.status !== 0) process.exit(generator.status ?? 1);

const packageJson = JSON.parse(
  await readFile(
    resolve(workspaceRoot, 'libs/media-playback-framework/package.json'),
    'utf8',
  ),
);
const sourceCommit = runGit(['rev-parse', 'HEAD']);
const sourceRepository =
  process.env.GITHUB_REPOSITORY ??
  parseGitHubRepository(runGit(['remote', 'get-url', 'origin']));
const exportedFiles = await listRegularFiles(targetDirectory);
const manifest = {
  schemaVersion: 1,
  sourceRepository,
  sourceCommit,
  packageName: packageJson.name,
  packageVersion: version,
  docsVersion,
  files: await Promise.all(
    exportedFiles.map(async (path) => ({
      path: relative(outputRoot, path).split(sep).join('/'),
      sha256: createHash('sha256')
        .update(await readFile(path))
        .digest('hex'),
    })),
  ),
};

await writeFile(
  resolve(outputRoot, 'release-manifest.json'),
  await format(JSON.stringify(manifest), { parser: 'json' }),
);

console.log(
  `Exported ${packageJson.name} ${version} documentation to ${relative(workspaceRoot, targetDirectory)}.`,
);

function parseArguments(args) {
  const parsed = {};

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument !== '--output' && argument !== '--version') {
      throw new Error(`Unknown argument: ${argument}`);
    }

    const value = args[index + 1];
    if (!value) throw new Error(`Missing value for ${argument}.`);
    parsed[argument.slice(2)] = value;
    index += 1;
  }

  if (!parsed.version) {
    throw new Error(
      'Usage: npm run docs:export-release -- --version <semver> [--output <directory>]',
    );
  }

  return parsed;
}

function assertInside(path, parent, label) {
  const pathFromParent = relative(parent, path);
  if (
    pathFromParent === '..' ||
    pathFromParent.startsWith(`..${sep}`) ||
    isAbsolute(pathFromParent)
  ) {
    throw new Error(
      `${label} must be inside ${relative(workspaceRoot, parent)}.`,
    );
  }
}

async function validateSourceTree(directory) {
  const directoryStat = await lstat(directory);
  if (!directoryStat.isDirectory() || directoryStat.isSymbolicLink()) {
    throw new Error(
      `Documentation export source must be a real directory: ${directory}`,
    );
  }

  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Documentation export does not allow symlinks: ${path}`);
    }
    if (entry.isDirectory()) {
      await validateSourceTree(path);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.mdx')) {
      throw new Error(`Documentation export allows only MDX files: ${path}`);
    }
  }
}

async function listRegularFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listRegularFiles(path)));
      continue;
    }
    if (!entry.isFile()) {
      throw new Error(`Export contains a non-regular file: ${path}`);
    }
    files.push(path);
  }

  return files.sort();
}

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

function runGit(args) {
  const result = spawnSync('git', args, {
    cwd: workspaceRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || `git ${args.join(' ')} failed.`);
  }
  return result.stdout.trim();
}

function parseGitHubRepository(remoteUrl) {
  const match = remoteUrl.match(
    /^(?:https:\/\/github\.com\/|git@github\.com:)([^/]+\/[^/]+?)(?:\.git)?$/,
  );
  if (!match) {
    throw new Error(
      `Could not identify a GitHub repository from ${remoteUrl}.`,
    );
  }
  return match[1];
}
