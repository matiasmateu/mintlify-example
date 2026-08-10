# Mintlify + Nx example

An example Nx monorepo containing a publishable media playback framework, an
internal Media SDK, and a Mintlify documentation site.

## Prerequisites

- Node.js 22 LTS (the version pinned in `.nvmrc`)
- npm 11 or newer

## Get started

```bash
npm install
npm run build
npm run docs:dev
```

The documentation preview is available at `http://localhost:3000`.

## Useful commands

| Command                                 | Purpose                                               |
| --------------------------------------- | ----------------------------------------------------- |
| `npm run build`                         | Build every Nx project                                |
| `npm run graph`                         | Open the Nx project graph                             |
| `npm run docs:dev`                      | Start the Mintlify preview                            |
| `npm run docs:generate`                 | Generate the Next API reference from TypeScript/JSDoc |
| `npm run docs:check`                    | Validate the Mintlify site                            |
| `npm run docs:links`                    | Check internal documentation links                    |
| `npm run docs:prepare-release -- 1.1.0` | Create an immutable documentation snapshot            |
| `npm run verify:push`                   | Run the pre-push validation suite                     |
| `npm run release:dry-run`               | Preview an independent Nx release                     |

## Repository structure

```text
.
├── libs/
│   └── media-playback-framework/
│       ├── docs/                  # Next and released library documentation
│       └── src/                   # Publishable Nx library source
│   └── media-sdk/
│       ├── docs/                  # Non-versioned SDK documentation
│       └── src/                   # Internal SDK source
├── docs/
│   ├── team/                      # Shared team resources
│   └── home.mdx                   # Site-level landing page
├── docs.json                      # Mintlify site and navigation config
├── nx.json                        # Nx tasks and independent releases
└── package.json                   # Workspace scripts and dependencies
```

See [the contributor guide](docs/contributing.mdx) for the versioned-docs
workflow.
