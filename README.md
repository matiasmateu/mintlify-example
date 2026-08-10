# Mintlify + Nx example

An example Nx monorepo containing a publishable media playback library and a
versioned Mintlify documentation site.

## Prerequisites

- Node.js 22 or newer
- npm 11 or newer

## Get started

```bash
npm install
npm run build
npm run docs:dev
```

The documentation preview is available at `http://localhost:3000`.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Build every Nx project |
| `npm run graph` | Open the Nx project graph |
| `npm run docs:dev` | Start the Mintlify preview |
| `npm run docs:check` | Validate the Mintlify site |
| `npm run docs:links` | Check internal documentation links |
| `npm run release:dry-run` | Preview an independent Nx release |

## Repository structure

```text
.
├── libs/
│   └── media-playback-framework/  # Publishable Nx library
├── docs/
│   ├── v0.1/                      # Legacy documentation snapshot
│   └── v1.0/                      # Current documentation snapshot
├── docs.json                      # Mintlify site and navigation config
├── nx.json                        # Nx tasks and independent releases
└── package.json                   # Workspace scripts and dependencies
```

See [the contributor guide](docs/contributing.mdx) for the versioned-docs
workflow.
