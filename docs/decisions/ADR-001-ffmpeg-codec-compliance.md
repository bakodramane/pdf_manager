# ADR-001: Ship Electron's non-proprietary FFmpeg build

| | |
|---|---|
| Status | **Accepted** — technical acceptance criteria AC1–AC7 verified (Windows CI [run 46542200010](https://github.com/bakodramane/pdf_manager/actions/runs/46542200010)); SignPath Foundation confirmation and LGPL legal review outstanding |
| Date | 1 December 2026 |
| Resolves | Eligibility assessment item **L4** ([SIGNPATH_ELIGIBILITY_ASSESSMENT.md](../signing/SIGNPATH_ELIGIBILITY_ASSESSMENT.md#licensing-and-components)) |
| Scope | Windows desktop editions (NSIS installer and portable). The web edition contains no FFmpeg. |

The repository's earlier decisions live in [docs/adr/](../adr/README.md);
this record was requested at this path and is indexed there too.

## Context

Electron 45.5.0 ships `ffmpeg.dll` built with Chrome branding. At Electron's
`v45.5.0` tag (`717817edf7cefc308967035a67796a318a970bbd`),
`build/args/all.gn` sets `ffmpeg_branding = "Chrome"` and
`proprietary_codecs = true`. Electron publishes a separate artefact,
`ffmpeg-v45.5.0-win32-x64.zip`, built with `build/args/ffmpeg.gn`:
`ffmpeg_branding = "Chromium"` and `proprietary_codecs = false`.

Proprietary codecs such as H.264 and AAC are patent-encumbered. That is a
redistribution question, and a possible concern for the SignPath Foundation's
"no proprietary components" condition. It is not a question of closed-source
code: FFmpeg is LGPL-licensed in both builds.

**Correction to the earlier assessment.** The L4 row was originally based on
finding codec *names* (`h264`, `aac`, `hevc`) as strings in the DLL. That
evidence is not reliable: FFmpeg keeps a codec-descriptor table for every
codec ID, so the non-proprietary build contains the same strings. The
evidence below uses Electron's build configuration and a structural
analysis of the registered decoders instead.

## Does PDF Manager need proprietary codecs?

No.

- No source file, bundled asset or Electron entry point uses `<video>`,
  `<audio>`, Web Audio, WebCodecs, MediaRecorder or media capture (searched
  `src/`, `electron/` and the built `dist/assets`).
- The desktop CSP sets `media-src 'none'` (`electron/security.cjs`), and
  camera and microphone permissions are denied.
- Images and PDFs are decoded by Chromium's image stack, PDF.js and
  WebAssembly decoders, not by FFmpeg.

## Decision

Set `downloadAlternateFFmpeg: true` in `electron-builder.yml`. With this
option, electron-builder 26.18.0 does the following for every packaging run
that unpacks Electron, including `--win dir` used by the SignPath workflow:

- It downloads `ffmpeg-v<electron>-win32-x64.zip` from Electron's GitHub
  release through `@electron/get`, which checks the archive against Electron's
  `SHASUMS256.txt`.
- It replaces `ffmpeg.dll` before Electron fuses are applied and before the
  signing hook runs.

Source: `app-builder-lib/out/electron/ElectronFramework.js`
(`prepareApplicationStageDirectory`) and `injectFFMPEG.js`.

The repository has no `electronDownload` override, so the download always
comes from Electron's official release, with checksum validation enabled.

No dependency is upgraded. `ffmpeg.dll` is **replaced, not deleted**:
Chromium delay-loads it, and removing it would break any future media use.

## Independent provenance pin

`scripts/ffmpeg-alternate.json` records:
- the Electron version (45.5.0) and Chromium version (156.0.8078.109, from
  Electron's `DEPS`);
- the archive URL and SHA-256 `446b018f…50e83e`, which matches the entry in
  Electron's `SHASUMS256.txt`;
- the DLL size and SHA-256 (1 675 776 bytes, `c21924f8…2c50b8`);
- the SHA-256 of the default DLL it replaces (`db2b0471…f8d0dbd0`).

`scripts/ffmpeg-alternate.mjs` provides three commands:

| Command | What it does |
|---|---|
| `check-pin` | Fails when the installed Electron differs from the pin, for example after a Dependabot upgrade that did not refresh it. |
| `verify` | Fails unless a DLL is byte-identical to the pinned build. It names the default build explicitly if that is what it finds. |
| `refresh` | Re-creates the pin after an upgrade: downloads only from `github.com/electron/electron/releases`, checks `SHASUMS256.txt` and that the archive contains only `ffmpeg.dll`. |

The pin itself was produced with `refresh`.

## Evidence

| Check | Result |
|---|---|
| Electron build configuration at `v45.5.0` | Default runtime: `all.gn` = Chrome + proprietary; FFmpeg artefact: `ffmpeg.gn` = Chromium + non-proprietary |
| Archive integrity | `ffmpeg-v45.5.0-win32-x64.zip` SHA-256 equals Electron's `SHASUMS256.txt` entry; contains only `ffmpeg.dll` |
| Architecture and signature | PE32+, machine `0x8664` (x64), no Authenticode signature (the same as the default build) |
| Registered decoders (structural analysis of `AVCodec` records, not strings) | Default build: H.264 and AAC decoders present. Alternate build: H.264 and AAC **absent**; HEVC absent in both. MP3, Vorbis, FLAC and PCM decoders present in both. Chromium has shipped MP3 in its non-proprietary build since the MP3 patents expired. |
| ABI | `electron.exe` delay-imports 45 symbols from `ffmpeg.dll`; both builds export all 45 (53 exports each) |
| Local packaging (Linux, official Windows Electron 45.5.0 distribution, `electron-builder --win dir`) | Logged "copying non-proprietary FFMPEG" before `@electron/fuses`; `win-unpacked/ffmpeg.dll` matches the pin |
| Windows CI ([run 46542200010](https://github.com/bakodramane/pdf_manager/actions/runs/46542200010), commit `5e4b607`) | electron-builder logged "copying non-proprietary FFMPEG"; `win-unpacked/ffmpeg.dll` verified; Setup and portable embed the pinned DLL; release artefact verification passed; packaged app launched |
| Licence text | Electron's `LICENSES.chromium.html` contains an `ffmpeg` section: "LGPL v2.1+ … GPL parts … only with `--enable-gpl`" |

## Licensing, attribution and source availability

- `THIRD-PARTY-NOTICES.txt` has an FFmpeg section covering: the exact
  archive, digest and download URL; LGPL-2.1-or-later; the full licence text
  in `LICENSES.chromium.html`; where to find the corresponding source; the
  fact that the DLL is replaceable; and the FFmpeg trademark notice.
- The shipped CycloneDX SBOM has an `ffmpeg` component recording: SHA-256,
  licence, distribution URL, version control system, and the build
  configuration.
- Corresponding source: Electron `v45.5.0` names Chromium 156.0.8078.109 in
  its `DEPS` file. Chromium's FFmpeg fork is at
  <https://chromium.googlesource.com/chromium/third_party/ffmpeg>.

## Limitations

- **Not legal advice.** Whether pointing to upstream source is enough to meet
  LGPL-2.1 section 6 for this distribution, or whether the project must ship
  or host the exact source (or a written offer), is a legal question. It is
  recorded as an owner decision.
- **Licence identifier.** The binary does not embed FFmpeg's licence string,
  and Chromium's FFmpeg build flags could not be read from this environment.
  The LGPL-2.1-or-later identifier therefore rests on Electron's shipped
  licence text and on Electron's configuration excluding proprietary codecs.
  It does not rest on a check of `--enable-gpl` in Chromium's build.
- **Decoder analysis.** The structural analysis is a reverse-engineering
  heuristic. The authoritative evidence is Electron's build configuration.
- **MP3 remains**, as in every Chromium-branded build.
- **Signing.** `ffmpeg.dll` stays an unsigned upstream binary. It is never
  signed with the project certificate
  ([inventory](../signing/SIGNABLE_ARTIFACT_INVENTORY.md)).
- **Runtime coverage.** Because the DLL is delay-loaded and PDF Manager uses
  no media, the launch smoke test proves that the app starts, not that FFmpeg
  decodes media. End-to-end tests run the development Electron runtime, not
  the packaged Windows app.

## Technical acceptance criteria (L4)

| # | Criterion | Status |
|---|---|---|
| AC1 | Packaging configured with `downloadAlternateFFmpeg: true`; no mirror or checksum override | Verified (config and test) |
| AC2 | Archive provenance from Electron's official release, verified against `SHASUMS256.txt`, pinned | Verified (`refresh`, `check-pin`) |
| AC3 | Unpacked build contains the pinned DLL, injected before fuses and signing | **Verified** locally and in Windows CI; also enforced in Release and the signing build |
| AC4 | **Installer and portable** both embed the pinned DLL | **Verified** — Windows CI [run 46542200010](https://github.com/bakodramane/pdf_manager/actions/runs/46542200010): `FfmpegSha256` `c21924f8…50b8` in the Setup and the portable app package |
| AC5 | Packaged app starts with the replaced DLL | **Verified** — same run: running after 20 s with window "PDF Manager — 100% local"; `ffmpeg.dll` not loaded at startup (delay-loaded) |
| AC6 | Notices and SBOM document FFmpeg | Verified (`build-meta/sbom-shipped.cdx.json`, `THIRD-PARTY-NOTICES.txt`) |
| AC7 | Existing tests pass, including OCR and offline | Verified locally (215 unit, 45 Node, 14 E2E) and in CI |
| — | SignPath Foundation accepts the component (external) | **Open** — [enquiry](../signing/SIGNPATH_FFMPEG_ENQUIRY.md) |

## Test evidence

Recorded in the pull request and in
[SIGNING_TEST_REPORT.md](../signing/SIGNING_TEST_REPORT.md#ffmpeg-codec-compliance).

## Outstanding SignPath Foundation questions

1. Is the unchanged Chromium-branded FFmpeg (LGPL, non-proprietary codecs,
   including MP3) acceptable?
2. Must unsigned upstream DLLs such as `ffmpeg.dll` remain unsigned, or does
   the Foundation expect them to be signed? The project will not sign them
   unless the Foundation explicitly requires and permits it.
3. Is the project's source-availability statement sufficient for the
   Foundation's purposes?

## Maintenance

On every Electron upgrade:
1. Take Chromium's version from Electron's `DEPS` and download the default
   Windows `electron-v<ver>-win32-x64.zip` from Electron's release.
2. Run
   `node scripts/ffmpeg-alternate.mjs refresh <chromium-version> <default ffmpeg.dll>`.
3. Review the pin diff, then commit it with the upgrade.

CI's `check-pin` step blocks upgrades that skip this.
