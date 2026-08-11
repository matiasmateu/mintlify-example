# Documentation repository migration

This record captures the rollback baseline and approved target state for moving
the Mintlify site out of the source repository. It contains no credentials.

## Recorded baseline

- Recorded: 2026-08-11
- Source repository: `matiasmateu/mintlify-example`
- Source deployment branch: `main`
- Source documentation root: repository root
- Mintlify project: `sxm-web-playback`
- Current URL: `https://sxm-web-playback.mintlify.site/`
- Current site visibility: public
- Current preview visibility: public
- Current GitHub App repository: `matiasmateu/mintlify-example`
- Current GitHub App branch: `main`
- Custom domains: none
- Assistant, Agent, Slack, analytics, and other integrations: disabled
- Remote rollback commit: `d9e52f38a64cb9a2c09967de5664ae2fd3c5a09e`
- Previous local main commit: `4717e05a082b6ba4568a429e632586bb60ecdf55`
- Migration baseline commit: `6b145c2ed3bca00e68155953be34499517975069`

At the baseline commit, dependency installation, Nx type-checking, generated
API documentation consistency, Mintlify build validation, and broken-link
validation passed.

## Approved POC target

- Documentation repository: `matiasmateu/documentation`
- Repository visibility: private
- Deployment branch: `main`
- Hosting: Mintlify subdomain
- Site access: every deployed page requires an authenticated user
- Authorization groups: none
- Public pages: none; `public: true` is prohibited
- Preview access: authenticated
- Confidential and Restricted content: excluded before export
- Source repository access for Mintlify: removed after cutover
- Assistant, Agent, Slack, analytics, and other integrations: disabled

## Approved production target

- Repository remains private.
- Full Authentication uses corporate OAuth/OIDC.
- Production uses an approved custom domain.
- Public pages remain prohibited unless a later decision explicitly changes
  this policy.
- Confidential and Restricted content remains excluded even when the site is
  authenticated.

## Rollback rule

The authenticated POC passed its production-site and preview access tests and
the Mintlify project now reads only `matiasmateu/documentation@main`. The old
site copy was subsequently removed from this repository. Its Git history and
the baseline commit identifiers above remain available for investigation, but
rollback must not reconnect or publish that historical copy without retaining
Private site visibility and authenticated previews.

## Source cleanup

After the POC cutover was validated, this repository removed the duplicated
Mintlify site configuration, site-level pages and assets, released framework
snapshots, Media SDK site pages, legacy snapshot preparation script, and
Mintlify CLI dependency.

The source repository intentionally retains:

- TypeScript source and JSDoc.
- TypeDoc tooling that generates API MDX only in ignored `.tmp` output.
- A checksummed exporter for generated API documentation only.
- The short-lived GitHub App workflow that opens documentation pull requests.

All authored documentation, approved snapshots, and committed MDX now live
only in `matiasmateu/documentation`. Its importer creates a release from the
latest approved snapshot and overlays the generated API artifact.

## Cross-repository release automation

Released documentation is exported from this repository and imported into the
documentation repository by the manually dispatched `Publish released
documentation` workflow. The workflow defaults to a non-publishing dry run.

Publishing uses a dedicated GitHub App installed only on
`matiasmateu/documentation`. Its short-lived token is explicitly scoped to
Contents and Pull requests and may open a pull request, but it may not bypass
review, required CI, or branch protection. Setup and revocation instructions are
recorded in `.github/documentation-automation-setup.md`.
