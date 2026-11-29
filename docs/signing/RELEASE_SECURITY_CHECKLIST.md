# Release security checklist (Windows signing)

Copy into the release issue or draft review. Complements the general
[maintainer release checklist](../release/checklist.md).

## Before the run

- [ ] `main` contains only reviewed pull requests since the last release;
      workflow, build-script, `.signpath/` and dependency changes were read
      line by line.
- [ ] CI, CodeQL and dependency review are green on the release commit;
      `npm audit --audit-level=high` reports nothing new.
- [ ] Version in `package.json` and `CHANGELOG.md` is new; no release or
      draft exists for it.
- [ ] Signing choice is deliberate: `unsigned` (labelled beta),
      `signpath` (production, `main` only) or `signtool`.
- [ ] For `signpath`: a test-signing run succeeded since the last
      configuration change; `SIGNPATH_ENABLED=true`; MFA active.

## During signing (SignPath approvals)

- [ ] Request parameters: `version` matches, `source-commit` is the
      intended `main` commit, `workflow-run` is this run.
- [ ] Request 1 contains only `PDF Manager.exe` and
      `Uninstall PDF Manager.exe`; request 2 only the Setup and portable
      executables for this version.
- [ ] Deny anything else.

## Draft review

- [ ] Workflow summary shows both SignPath request URLs; *verify* job
      passed in **Production** mode; `signing-evidence-production` artefact
      exists (keep a copy with the release records).
- [ ] Exactly seven assets; no `-UNSIGNED` in signed filenames; title has
      no `(UNSIGNED)`; notes contain the SignPath acknowledgement only for
      SignPath-signed drafts.
- [ ] Download both executables on Windows and verify independently:
      `Get-AuthenticodeSignature` → `Valid`, expected publisher, timestamp
      ([guide](VERIFY_WINDOWS_SIGNATURE.md)); `sha256sum --strict -c
      SHA256SUMS.txt`; `gh attestation verify` for each asset.

## Windows acceptance tests (real Windows 10/11 x64, standard user)

- [ ] Installer: file properties show a valid signature; installs to
      `%LOCALAPPDATA%\Programs\PDF Manager` with no elevation prompt; Start
      Menu and desktop shortcuts work; the app launches.
- [ ] Installed `PDF Manager.exe` and `Uninstall PDF Manager.exe` show
      `Valid` signatures by the expected publisher.
- [ ] Portable runs without administrator rights from a user folder.
- [ ] Core operations: open, merge, split, rotate, annotate, export, OCR
      (English and French) — offline (network disabled).
- [ ] Uninstall through Windows Settings removes the app.
- [ ] Optional: network capture during the smoke test shows no traffic.
- [ ] Record SmartScreen behaviour honestly (warnings can persist for new
      releases).

## Publication

- [ ] Publish manually; never edit assets in place afterwards.
- [ ] Refresh `website/data/release.json` with signing evidence
      (`signed-verified`), update `code-signing.json` if this is the first
      signed release, run `npm run test:site`, merge and redeploy Pages.
- [ ] Mirror only the unmodified signed binaries to distribution channels.
