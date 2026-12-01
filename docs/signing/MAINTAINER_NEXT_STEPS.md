# Maintainer activation checklist

Every item is an action only the owner (Dramane Bako, `bakodramane`) can
perform. None has been done by the preparation work. Order matters.

## A. Before applying

| # | Action | Prerequisites | Where | Expected outcome | Verification |
|---|---|---|---|---|---|
| A1 | Review this pull request and the [eligibility assessment](SIGNPATH_ELIGIBILITY_ASSESSMENT.md); merge if satisfied | — | PR on GitHub | `docs/signing/`, workflows and site changes on `main` | CI green on `main`; files visible on GitHub |
| A2 | Deploy the website | A1 | Actions → *Deploy web edition (GitHub Pages)* → Run on `main` | Both language pages show "Windows code signing … preparing" | Open `/site/#code-signing` and `/site/fr/#code-signing` |
| A3 | Enable GitHub two-factor authentication | — | <https://github.com/settings/security> | 2FA active; recovery codes stored offline | GitHub shows "Two-factor authentication: Enabled" |
| A4 | Protect `main` and release tags (see [below](#a4-protect-main-and-release-tags)) | A1 | <https://github.com/bakodramane/pdf_manager/settings/rules> | Direct pushes and force pushes to `main` refused; `v*` tags protected | Try a direct push to `main` from a test clone: rejected |
| A5 | Enable private vulnerability reporting (if not already) | — | <https://github.com/bakodramane/pdf_manager/settings/security_analysis> | "Report a vulnerability" visible on the Security tab | Security tab, logged out |
| A6 | Review [ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md) (non-proprietary FFmpeg shipped); decide whether to host FFmpeg's corresponding source; send the [FFmpeg enquiry](SIGNPATH_FFMPEG_ENQUIRY.md) | FFmpeg PR merged | E-mail/contact from <https://signpath.org/> | Foundation answer recorded | Answer linked in the assessment row L4 |
| A7 | Read current Foundation terms and compare with the assessment | — | <https://signpath.org/terms> | Any new requirement turned into a PR | Assessment rows updated |
| A8 | Confirm application answers; fill `<<OWNER: …>>` placeholders | A7 | [SIGNPATH_APPLICATION.md](SIGNPATH_APPLICATION.md) | Final answers ready | Self-review |
| A9 | Submit the application yourself | A1–A8 | Form linked from <https://signpath.org/> | Confirmation from the Foundation | Confirmation e-mail kept |
| A10 | Record status `applied` | A9 | PR editing `website/data/code-signing.json` (`status`, `updatedOn`); then redeploy Pages | Site says "has applied … decision pending" | `npm run test:site`; live site |

### A4. Protect `main` and release tags

Create a **branch ruleset** targeting the default branch:
- Restrict deletions; block force pushes;
- Require a pull request before merging (0 required approvals while you are
  the only maintainer; enable "Require conversation resolution");
- Require status checks: *Lint, types, unit, build, E2E (Linux)*,
  *Unit, build, E2E (Windows)*, *Windows packages (UNSIGNED development
  build)*, *Bilingual site and Pages coexistence (Linux)*, *CodeQL* `analyze`;
- No bypass list (or only for emergencies, documented).

Create a **tag ruleset** for `v*`: restrict creation/update/deletion to
repository admins; block force pushes.

These match the SignPath pipeline-policy template
(`.signpath/pipeline-policies/release-signing.yml`).

## B. Following acceptance

| # | Action | Prerequisites | Where | Expected outcome | Verification |
|---|---|---|---|---|---|
| B1 | Record status `accepted` | Acceptance e-mail | `website/data/code-signing.json`; redeploy Pages | Site says accepted, files still unsigned | Live site |
| B2 | Create/join the SignPath organisation; enable MFA | Invitation | <https://app.signpath.io/> | Account with MFA | SignPath profile shows MFA |
| B3 | Link the GitHub.com trusted build system; create project with repository URL | B2 | SignPath → Trusted build systems / Projects | Project exists | Project page |
| B4 | Create artifact configurations from `.signpath/artifact-configurations/*.xml` | B3 | SignPath → Project → Artifact configurations | Two configurations saved without validation errors | SignPath shows them as valid |
| B5 | Create `test-signing` and `release-signing` policies (origin verification, allowed branch `main`, manual approval, approver = you) | B3 | SignPath → Project → Signing policies | Policies exist | Policy pages |
| B6 | Optional: pipeline policies (Log, then Enforce) | A4, B5 | SignPath → Pipeline policies | Policies attached | First request shows policy results |
| B7 | Create the CI user (submitter only); generate the API token | B5 | SignPath → Users | Token copied once | Token works in B9 |
| B8 | Create environments `signpath-test` and `signpath-production` with the `SIGNPATH_API_TOKEN` secret and branch rules | B7 | <https://github.com/bakodramane/pdf_manager/settings/environments> | Environments with secret | Environment pages |
| B9 | Set repository variables (see [setup](SIGNPATH_SETUP.md#2-github-configuration)); leave `PDFM_EXPECTED_PUBLISHER` empty until C3 | B3–B5 | <https://github.com/bakodramane/pdf_manager/settings/variables/actions> | Variables present | Preflight passes in C1 |
| B10 | Enable signing: `SIGNPATH_ENABLED=true` | B4–B9 | Repository variables | Signing workflows can run | C1 preflight |

## C. First signed release

| # | Action | Prerequisites | Where | Expected outcome | Verification |
|---|---|---|---|---|---|
| C1 | Trusted test build | B10 | Actions → *Windows code signing (SignPath)* → Run (mode `test`) on a branch | Preflight and build pass; request 1 submitted | Workflow summary shows request URL |
| C2 | Approve test requests (if required); let the run finish | C1 | SignPath | `INTERNAL-TEST-SIGNED-windows-x64` and `signing-evidence-test` artefacts | *verify* job passed in Test mode; `UninstallerSeen` true |
| C3 | Set `PDFM_EXPECTED_PUBLISHER` from the **release** certificate subject shown in SignPath (and optionally `PDFM_EXPECTED_SIGNER_THUMBPRINTS`) | Foundation certificate assigned | Repository variables | Exact subject configured | Matches certificate details |
| C4 | Fix issues found by the test run through PRs; repeat C1–C2 until green | C2 | — | Green test run | — |
| C5 | Production build | C3, C4 | Actions → *Release (draft)* on `main`, `signing: signpath` | Two release-signing requests | SignPath shows them pending |
| C6 | Approve both production requests after checking parameters | C5 | SignPath | Draft release created | *verify* passed in Production mode; draft notes include acknowledgement |
| C7 | Independent Windows verification and acceptance tests | C6 | Clean Windows 10/11 x64, standard user | All [checklist](RELEASE_SECURITY_CHECKLIST.md) items pass | Recorded results |
| C8 | Publish the draft manually | C7 | GitHub Releases | Signed release public | Release page |
| C9 | Refresh website snapshot with signing evidence | C8 | `npm run site:release:refresh -- --tag v<version> --channel beta|stable --evidence evidence.json` where `evidence.json` maps each executable's SHA-256 to `{"status":"signed-verified","method":"authenticode","checkedOn":"YYYY-MM-DD"}` | `release.json` updated | `npm run site:release:check`, `npm run test:site` |
| C10 | Activate acknowledgement | C9 | `code-signing.json` → `"status": "active"`; update [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md) "Current status", publisher name and acknowledgement section; README signing note | Site shows "Free code signing provided by SignPath.io, certificate by SignPath Foundation." | Build refuses `active` unless the release is `signed-verified`; live site check |
| C11 | Update distribution listings | C8 | WinGet/Scoop manifests in `docs/distribution/`, PortableApps, SourceForge, AlternativeTo (manual) | Listings point to the signed, unmodified binaries | Checksums in manifests match `SHA256SUMS.txt` |
