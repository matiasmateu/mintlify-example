import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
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
const outputRoot = resolve(
  workspaceRoot,
  options.output ?? '.tmp/docs-export/release',
);
const relativeReferencePath = `libs/media-playback-framework/docs/v${docsVersion}/reference/controller.mdx`;
const referencePath = resolve(outputRoot, relativeReferencePath);

assertInside(outputRoot, allowedOutputRoot, 'output directory');
assertInside(referencePath, outputRoot, 'generated API reference');

if (await pathExists(outputRoot)) {
  throw new Error(
    `${relative(workspaceRoot, outputRoot)} already exists. Release exports never overwrite existing output.`,
  );
}

await mkdir(dirname(referencePath), { recursive: true });

const generator = spawnSync(
  process.execPath,
  [
    resolve(workspaceRoot, 'tools/docs/generate-api-docs.mjs'),
    '--output',
    referencePath,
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
const manifest = {
  schemaVersion: 2,
  artifactKind: 'generated-api-reference',
  sourceRepository,
  sourceCommit,
  packageName: packageJson.name,
  packageVersion: version,
  docsVersion,
  files: [
    {
      path: relativeReferencePath,
      sha256: createHash('sha256')
        .update(await readFile(referencePath))
        .digest('hex'),
    },
  ],
};

await writeFile(
  resolve(outputRoot, 'release-manifest.json'),
  await format(JSON.stringify(manifest), { parser: 'json' }),
);

console.log(
  `Exported generated API documentation for ${packageJson.name} ${version}.`,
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

async function pathExists(path) {
  try {
    await stat(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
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
