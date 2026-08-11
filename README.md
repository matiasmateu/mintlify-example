# Media playback source workspace

This Nx workspace contains the Media Playback Framework, the internal Media
SDK, and the source-side documentation generation and release-export tooling.
The deployed Mintlify site lives in the separate private
[`matiasmateu/documentation`](https://github.com/matiasmateu/documentation)
repository.

## Prerequisites

- Node.js 22 LTS (the version pinned in `.nvmrc`)
- npm 11 or newer

## Get started

```bash
npm ci
npm run build
```

## Documentation workflow

TypeScript and JSDoc are the API source of truth. Private unreleased framework
guidance remains under `libs/media-playback-framework/docs/next`; Mintlify does
not have access to this repository.

```bash
# Regenerate the private Next API reference
npm run docs:generate

# Verify that the committed generated reference is current
npm run docs:generated:check

# Export a checksummed bundle for a real package release
npm run docs:export-release -- --version 3.0.0
```

The manually dispatched `Publish released documentation` GitHub workflow can
run the export/import process as a dry run or open a protected pull request in
the documentation repository. Released snapshots, site pages, navigation,
assets, validation, and deployment are owned only by that repository.

## Useful commands

| Command                                          | Purpose                                       |
| ------------------------------------------------ | --------------------------------------------- |
| `npm run build`                                  | Build every Nx project                        |
| `npm run typecheck`                              | Type-check the workspace                      |
| `npm run graph`                                  | Open the Nx project graph                     |
| `npm run docs:generate`                          | Generate the private Next API reference       |
| `npm run docs:generated:check`                   | Reject stale generated API documentation      |
| `npm run docs:export-release -- --version 3.0.0` | Create a verified release bundle              |
| `npm run verify:push`                            | Run source and generated-documentation checks |
| `npm run release:dry-run`                        | Preview an independent Nx release             |

## Repository structure

```text
.
├── libs/
│   ├── media-playback-framework/
│   │   ├── docs/next/            # Private unreleased docs and API reference
│   │   └── src/                  # Publishable library source and JSDoc
│   └── media-sdk/src/            # Internal SDK source
├── tools/docs/                   # TypeDoc renderer and release exporter
├── typedoc.json                  # TypeDoc public API configuration
├── nx.json                       # Nx tasks and release policy
└── package.json                  # Workspace scripts and dependencies
```
