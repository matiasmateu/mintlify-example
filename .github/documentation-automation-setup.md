# Documentation automation setup

The release workflow uses a dedicated GitHub App to open pull requests in
`matiasmateu/documentation`. Do not reuse the Mintlify GitHub App or a personal
access token.

## 1. Create the POC GitHub App

Create a GitHub App named for documentation release automation. Disable
webhooks and grant only these repository permissions:

- Contents: Read and write
- Pull requests: Read and write
- Metadata: Read-only, which GitHub includes automatically

Install the App on the `matiasmateu` account and select only the private
`documentation` repository. Do not install it on the source repository; the
source workflow uses its read-only `GITHUB_TOKEN` for that checkout.

Record the App Client ID and generate one private key. Treat the downloaded key
as a credential and remove the local copy after it has been stored in GitHub.

## 2. Protect the source environment

In `matiasmateu/mintlify-example`, create the GitHub Actions environment
`documentation-publication-poc` before running the workflow.

Configure:

- Deployment branches: protected branches only, or `main` only.
- Required reviewers when a second POC reviewer is available.
- Environment variable `DOCS_AUTOMATION_CLIENT_ID` containing the GitHub App
  Client ID.
- Environment secret `DOCS_AUTOMATION_PRIVATE_KEY` containing the complete PEM
  private key.

Do not print, transform, or commit the private key. The official token action
mints an installation token scoped to the documentation repository, explicitly
downscopes it to Contents and Pull requests, masks it, and revokes it when the
job finishes.

## 3. Run a non-publishing test

From **Actions → Publish released documentation → Run workflow** on `main`:

1. Enter an unused test package version such as `3.2.0`.
2. Leave **Push a documentation branch and open a pull request** disabled.
3. Approve the protected environment, if configured.
4. Confirm source checks, export, private documentation checkout, import,
   content policy, Mintlify validation, links, and the Critical dependency audit
   all pass.
5. Confirm no branch or pull request was created in the documentation
   repository.

## 4. Publish a real release pull request

Repeat the workflow with the real package version and explicitly enable
**Push a documentation branch and open a pull request**. The App may create the
branch and pull request, but it must not bypass branch protection or merge it.
Normal documentation CODEOWNER review and CI remain mandatory.

If a run fails after pushing its versioned branch, inspect the run before
removing or retrying anything. The workflow refuses to overwrite a remote
version branch or an existing released documentation directory.

## 5. Rotate or revoke access

For routine rotation, generate a new App private key, replace the environment
secret, run a dry test, and then delete the old key from the App settings.

For emergency revocation:

1. Cancel active documentation publication runs.
2. Delete `DOCS_AUTOMATION_PRIVATE_KEY` from the protected environment.
3. Delete all active private keys from the GitHub App or uninstall the App from
   the documentation repository.
4. Review App-created branches, pull requests, commits, and audit logs before
   restoring access.

Installation tokens are normally revoked by the token action when the job
finishes and otherwise expire after one hour. Revoking the App installation or
its private keys prevents new tokens from being minted.
