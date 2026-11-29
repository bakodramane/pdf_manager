# Windows release signing

Current status: **unsigned** releases; SignPath Foundation application in
preparation. Policy: [code signing policy](../signing/CODE_SIGNING_POLICY.md).
Full documentation: [docs/signing/](../signing/README.md).

`Release (draft)` has an explicit `signing` input. It defaults to
`unsigned`; tag pushes never opt in.

| `signing` | Route | Requirements |
|---|---|---|
| `unsigned` | `release-unsigned` environment; `-UNSIGNED` filenames, release title and notes; verification asserts that the project executables carry **no** signature | — |
| `signpath` | Reusable [`windows-code-signing.yml`](../../.github/workflows/windows-code-signing.yml) in production mode: two SignPath requests with manual approval, content proof and Windows verification before the draft job | `main` only; `SIGNPATH_ENABLED=true`; SignPath variables, `signpath-production` environment and `PDFM_EXPECTED_PUBLISHER` ([setup](../signing/SIGNPATH_SETUP.md)) |
| `signtool` | Provider-neutral hook [`build/sign.cjs`](../../build/sign.cjs) in the protected `release-signing` environment (`PDFM_SIGN_MODE=signtool`, signtool arguments, RFC 3161 timestamp URL) | `PDFM_EXPECTED_PUBLISHER` (now mandatory for this route as well) |

Never commit keys or credentials. A provider login action must be reviewed
and pinned to a full SHA before use.

Fail-closed rules: `PDFM_REQUIRE_SIGNING=1` makes missing or failing
`signtool` signing fatal; `scripts/signing/verify-signatures.ps1` runs in
`Production` mode for signed builds (valid signature, expected publisher,
code-signing EKU, RFC 3161 timestamp, SHA-256 digest, `signtool verify`);
the draft job runs only when exactly one Windows path succeeded. Do not
remove these gates or replace them with a self-signed certificate. Both
Portable and NSIS signatures must be checked again during
[maintainer review](checklist.md) and the
[release security checklist](../signing/RELEASE_SECURITY_CHECKLIST.md).
