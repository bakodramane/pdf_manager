# SignPath setup (after Foundation acceptance)

Everything in this guide is an **owner action** that requires SignPath and
GitHub administrator access. Nothing here is configured yet. Do not start
before the Foundation has accepted the project
([application guide](SIGNPATH_APPLICATION_GUIDE.md)).

Official references (SignPath documentation, read 29 Nov 2026 from
<https://github.com/SignPath/documentation> at `79ccd4a`):
[GitHub trusted build system](https://docs.signpath.io/trusted-build-systems/github),
[origin verification](https://docs.signpath.io/origin-verification/),
[projects and signing policies](https://docs.signpath.io/projects),
[artifact configuration](https://docs.signpath.io/artifact-configuration),
[pipeline policies](https://docs.signpath.io/pipeline-policies),
[users and CI users](https://docs.signpath.io/users).

## 1. SignPath organisation and project

The Foundation normally creates or assigns the organisation and certificate.
In SignPath:

1. **Trusted build system:** add the predefined **GitHub.com** trusted build
   system to the organisation and link it to the project.
2. **Project:** name `PDF Manager`; slug of your choice (for example
   `pdf_manager`; ASCII letters, digits, `.`, `-`, `_`). **Repository URL:**
   `https://github.com/bakodramane/pdf_manager`.
3. **Optional:** install the [SignPath GitHub App](https://github.com/apps/signpath)
   on this repository only (needed for audit-log based policy evaluation).
4. **Artifact configurations** (create two, from XML):
   - `app-binaries` ← [`.signpath/artifact-configurations/app-binaries.xml`](../../.signpath/artifact-configurations/app-binaries.xml)
   - `distribution-executables` ← [`.signpath/artifact-configurations/distribution-executables.xml`](../../.signpath/artifact-configurations/distribution-executables.xml)
   SignPath validates them on save. If it reports a schema or metadata
   problem, fix the file in the repository first, then paste it again.
5. **Signing policies:**

   | Policy | Purpose | Certificate | Submitters | Approval | Trusted build system | Origin verification | Allowed branches |
   |---|---|---|---|---|---|---|---|
   | `test-signing` | Test | test certificate provided by SignPath/Foundation | CI user | as required by the Foundation | required | recommended | any branch of this repository |
   | `release-signing` | Release | Foundation release certificate | CI user | **required** (approver: the maintainer) | required | **required** | `main` |

6. **Pipeline policies (optional, recommended):** paste
   [`.signpath/pipeline-policies/release-signing.yml`](../../.signpath/pipeline-policies/release-signing.yml)
   and [`test-signing.yml`](../../.signpath/pipeline-policies/test-signing.yml)
   as internal definitions, attach with level **Log**, and switch to
   **Enforce** after a successful request. The documentation spells the
   runner key both `require_github_hosted` (example) and
   `required_github_hosted` (table); use the spelling the SignPath editor
   accepts. The SCM policy needs the main-branch ruleset from
   [MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md#a4-protect-main-and-release-tags).
7. **CI user:** create a CI user with **submitter** permission on both
   policies and no other role. Generate its API token and store it only in
   GitHub (step 2). The token is shown once.
8. **Your interactive user:** enable MFA; be an approver of
   `release-signing`.

## 2. GitHub configuration

Settings → **Environments** (`https://github.com/bakodramane/pdf_manager/settings/environments`):

| Environment | Secrets | Protection |
|---|---|---|
| `signpath-test` | `SIGNPATH_API_TOKEN` (CI user token) | Deployment branches: *selected branches* — the branches you use for test signing (or all branches of this repository) |
| `signpath-production` | `SIGNPATH_API_TOKEN` (same or a separate CI user) | Deployment branches: `main` only; required reviewer: yourself (recommended; leave "Prevent self-review" off while you are the only maintainer) |

Settings → **Secrets and variables → Actions → Variables** (repository
variables, `https://github.com/bakodramane/pdf_manager/settings/variables/actions`):

| Variable | Source | Example format (not real values) |
|---|---|---|
| `SIGNPATH_ENABLED` | Your decision; signing stays disabled unless exactly `true` | `true` |
| `SIGNPATH_ORGANIZATION_ID` | SignPath → organisation settings (GUID) | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `SIGNPATH_PROJECT_SLUG` | Project slug from §1.2 | `pdf_manager` |
| `SIGNPATH_TEST_POLICY_SLUG` | Test policy slug | `test-signing` |
| `SIGNPATH_RELEASE_POLICY_SLUG` | Release policy slug | `release-signing` |
| `SIGNPATH_APP_ARTIFACT_CONFIGURATION_SLUG` | Slug of the app-binaries configuration | `app-binaries` |
| `SIGNPATH_DISTRIBUTION_ARTIFACT_CONFIGURATION_SLUG` | Slug of the distribution configuration | `distribution-executables` |
| `PDFM_EXPECTED_PUBLISHER` | **Subject of the certificate actually used by the release policy**, copied from SignPath (certificate details) or from the first test-verified file's `SignerCertificate.Subject`. Either the full distinguished name (exact match) or only the CN value (exact match on CN) | `CN=…` |
| `PDFM_EXPECTED_SIGNER_THUMBPRINTS` | Optional allow-list of SHA-1 thumbprints (comma-separated) for rotation | `AB12…,CD34…` |

Design change from the original brief: a single
`SIGNPATH_ARTIFACT_CONFIGURATION_SLUG` is replaced by two variables because
NSIS containers cannot be deep-signed and two requests are needed
([architecture](SIGNING_ARCHITECTURE.md#why-two-signing-requests)).

The token never goes into repository variables, files, issues or logs.
Workflows reference it only in the two submit jobs.

## 3. Validate with test signing first

1. Actions → **Windows code signing (SignPath)** → *Run workflow* on the
   branch to test (mode `test`).
2. Approve both requests in SignPath if the test policy requires it.
3. Expect: preflight passes; both submit jobs show the SignPath request
   URL; "Prove each returned file…" passes; *verify* passes in Test mode;
   artefacts `INTERNAL-TEST-SIGNED-windows-x64` and `signing-evidence-test`.
4. Download the evidence and check that the embedded uninstaller was found
   in the Setup (`Embedded.Setup.UninstallerSeen = true`).
5. Fix any failure on a branch, merge, and repeat.

## 4. Production

Only after a successful test run: Actions → **Release (draft)** → *Run
workflow* on `main` with `signing: signpath`. Approve both release-signing
requests after checking commit and run. Review the draft with the
[release security checklist](RELEASE_SECURITY_CHECKLIST.md).

## Disabling

Set `SIGNPATH_ENABLED` to anything other than `true` (or delete it). Every
signing run then fails at preflight; unsigned releases and Pages are
unaffected.
