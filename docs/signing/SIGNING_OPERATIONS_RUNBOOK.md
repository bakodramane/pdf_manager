# Signing operations runbook

Applies once SignPath signing is configured. **Owner** = needs GitHub
repository admin; **SignPath admin** = needs SignPath organisation admin
(the maintainer, or Foundation staff where noted).

## Routine signed release

1. Merge the release changes to `main` through a pull request with green CI.
   Update `package.json` version and `CHANGELOG.md`.
2. Check there is no existing release or draft for the version.
3. Actions → **Release (draft)** → branch `main` → `signing: signpath`.
4. Approve SignPath request 1 (`app-binaries`), then request 2
   (`distribution-executables`) after checking each request's parameters:
   `version`, `source-commit` (equals the `main` head you intended),
   `workflow-run` (this run).
5. Wait for the draft. Work through the
   [release security checklist](RELEASE_SECURITY_CHECKLIST.md).
6. Publish manually. Refresh the website snapshot with signing evidence and
   redeploy Pages ([MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md#c-first-signed-release)).

## Approvals

Approve only when the request comes from the expected run on `main`, the
artefact contains exactly the expected files, and you started the release.
**Deny** anything unexpected: a single denial aborts the request and the
workflow fails closed. Never approve a request to "unblock" a run you do not
understand.

## Failures

| Symptom | Likely cause | Action |
|---|---|---|
| Preflight: `SIGNPATH_ENABLED` / missing variable | Configuration | Fix repository variables ([setup](SIGNPATH_SETUP.md)) |
| Preflight: ref or event | Started from a branch/tag or by push | Start a new run on `main` via *Run workflow* |
| "Secret SIGNPATH_API_TOKEN is not configured" | Environment secret missing or wrong environment | Owner: add the secret to `signpath-production`/`signpath-test` |
| SignPath action: authentication error | Token revoked/expired or wrong organisation ID | Owner: regenerate token (SignPath admin), update secret |
| SignPath: origin verification or policy violation | Branch not allowed, re-run, self-hosted runner, ruleset missing | Do not weaken the policy; start a fresh run on `main`; fix the ruleset |
| SignPath: artifact configuration mismatch | File names/metadata changed (version, product or company name) | Update the XML template in the repo, review, paste into SignPath, re-run fresh |
| Request denied or timed out (5 400 s) | Approver denied or did not act | Investigate; start a fresh run when ready |
| "content differs from the submitted file" | Signing service returned unexpected bytes, or NSIS uninstaller not reproducible | **Stop.** Keep the evidence; open a security issue privately; contact SignPath support. Do not bypass the check |
| verify: unexpected certificate / missing timestamp / sha1 | Certificate rotation or configuration error | Confirm the new certificate with SignPath; update `PDFM_EXPECTED_SIGNER_THUMBPRINTS`/`PDFM_EXPECTED_PUBLISHER` through review; re-run fresh |

Never re-run an old failed run to sign a newer state; always start a new
run (the pipeline policy template sets `disallow_reruns: true`).

## Expired or revoked certificate; rotation

- Timestamped signatures remain valid after certificate expiry; nothing to
  re-sign.
- New certificate: SignPath admin updates the release policy; owner adds
  the new thumbprint to `PDFM_EXPECTED_SIGNER_THUMBPRINTS` (keep the old one
  until the first verified release with the new one), and updates
  `PDFM_EXPECTED_PUBLISHER` only if the subject changes. Record the change
  in the code signing policy.
- **Revocation** (Foundation/CA decision): signatures may become invalid,
  depending on the revocation date. Publish an advisory, re-sign and
  re-release affected versions under new version numbers if the Foundation
  issues a new certificate.

## Compromised token

1. Owner: set `SIGNPATH_ENABLED=false` (stops all signing immediately).
2. SignPath admin: revoke/regenerate the CI user's API token; review the
   signing request history for unknown requests; deny pending requests.
3. Owner: replace the environment secret; review recent workflow runs and
   audit log (`https://github.com/bakodramane/pdf_manager/settings/audit-log`
   is organisation-only; for a personal account review Actions history and
   security log at <https://github.com/settings/security-log>).
4. If any unexpected file was signed, follow *Incorrect publication* below
   and contact SignPath support.

## Compromised maintainer account

1. Recover the account; rotate password and 2FA; revoke sessions, personal
   access tokens, SSH keys and OAuth apps.
2. Disable signing (`SIGNPATH_ENABLED=false`), revoke the SignPath token,
   ask SignPath to suspend the project if signing activity is suspicious.
3. Review commits, tags, releases, rulesets, environments and secrets for
   changes; revert through reviewed pull requests.
4. Notify the Foundation and users (advisory) if a signed release could be
   affected.

## Suspicious workflow or build-script changes

Treat any change to `.github/workflows/`, `build/`, `scripts/signing/`,
`.signpath/`, `electron-builder.yml`, `package.json` or the lockfile as
security-sensitive (CODEOWNERS marks them). Review the diff line by line;
external downloads in build scripts are not accepted. If such a change
reached `main` unexpectedly, disable signing before investigating.

## Compromised dependency

1. Disable signing; check advisories and which releases include the
   version (SBOMs).
2. Fix through a reviewed pull request (pin or upgrade), rebuild, re-sign
   under a new version.
3. Withdraw affected releases if the dependency is shipped and exploitable.

## Incorrect publication or withdrawal

- A wrong file published: mark the GitHub release as a pre-release or
  remove the asset only after preserving evidence (hashes, run URL); publish
  a corrected release under a **new version**; never replace assets in place
  or move tags.
- Malicious signed file: remove it, publish a security advisory, notify the
  SignPath Foundation immediately (they may revoke the certificate), and
  update the website status.

## Incident notification

- Users: GitHub security advisory and release notes; website status update.
- SignPath Foundation / SignPath support: <https://signpath.io/support>
  (contact options listed there) for anything involving signed files,
  tokens, certificates or policy violations.
- Record the timeline, evidence and decisions in a private advisory draft.

## Recovery checklist

- [ ] Root cause understood and fixed through a reviewed pull request.
- [ ] New API token in place; old one revoked.
- [ ] `SIGNPATH_ENABLED=true` restored only after a successful test run.
- [ ] Policy, runbook and website status updated.
