# Product website implementation

Base and published beta tag commit: `34c89e6b326ead6e7e0f66a86c09ca52636d3a1b`. The deployed editor returned HTTP 200 and rendered in Chromium. GitHub Pages still serves `1ffc2c901420d50c81803d801eb62f1238aa3d80`. The website remains a review candidate until the maintainer deploys it. [Pages run](https://github.com/bakodramane/pdf_manager/actions/runs/46153350016)

| Milestone | Evidence |
| --- | --- |
| M0 | Inspected source, runtime and release. Confirmed public editor, Pages SHA and exact draft release failure. |
| M1 | Added static generation, isolated staging and the verified release snapshot. Five deterministic metadata checks passed. |
| M2 | Finished bilingual copy, responsive layouts, real English and French editor captures, SEO metadata and browser checks. |
| M3 | Reproduced old-worker interception and verified explicit activation, offline use, and a scoped reset. Added read-only PR checks and main-only manual Pages staging. |
| M4 | Completed local regression tests and the deployment, rollback and launch guide. Submitted implementation for maintainer review. |

All seven files from the published beta matched GitHub's asset sizes and SHA-256 digests. The six payloads matched the downloaded checksum manifest. Windows Authenticode reported `NotSigned` for both executables. No released executable was run. The GitHub signer-workflow check verified the checksum manifest's attestation. The successful manual release ran at the base SHA. The later tag workflow's final step refused to modify the already published release. [Beta downloads](https://github.com/bakodramane/pdf_manager/releases/tag/v0.2.0-beta.1) · [Successful manual release](https://github.com/bakodramane/pdf_manager/actions/runs/46191681224) · [Tag workflow](https://github.com/bakodramane/pdf_manager/actions/runs/46199681183)

## Local validation on Windows

Node 24.16.0 with Poppler, Playwright 1.63.0 Chromium and Firefox, and Electron 45.5.0.

| Command | Result |
| --- | --- |
| `npm run test:check-prereqs` | Poppler executables found. |
| `npm run lint` and `npm run typecheck` | Passed. |
| `npm test` | 215 tests in 18 suites passed. |
| `node --test scripts/release.test.mjs` | 21 passed. |
| `npm run test:site` and `npm run test:pages` | Seven release metadata tests and two built-output tests passed. |
| `npm run build:pages` | Editor, notices and shipped SBOM generated. The Pages assembly copies the editor files byte for byte. |
| `npm run test:e2e` | All 14 browser and Electron tests passed. The OCR test now selects English through the UI. The original test reproduced its locale-dependent failure on the base commit. |
| `npm run test:e2e:site` | Five Chromium tests passed, including the four review captures and the legacy transition with mixed OCR offline. |
| Firefox site run with `SITE_BROWSER=firefox` | Four passed, including worker migration and mixed OCR. The screenshot-only test was skipped in Firefox. |
| `node --use-system-ca scripts/site-release.mjs check` | Live release and checksum manifest match the snapshot. |
| `npm audit --audit-level=high` | Passed the gate. The existing Electron packaging dependency tree reported six moderate findings. |

The scripted reflow checks covered 320, 375, 768, 1024 and 1440 CSS px and 200% text size. Axe 4.11.1 reported zero violations for the tested WCAG 2.2 AA rule set on both languages at mobile and desktop widths. Keyboard checks exercised the skip link and disclosure controls. Screen-reader testing, real mobile devices and native Windows install/uninstall acceptance remain unverified.

Per-language transfer estimates from `npm run test:pages` gzip the HTML and CSS separately and count image bytes as already encoded. English transfers 91,228 raw bytes or an estimated 69,518 bytes compressed. French transfers 98,670 raw bytes or 75,322 bytes compressed. JavaScript is 0 bytes. Local Lighthouse 13.6.0 with simulated mobile throttling scored 100/100/100/92 in English and 97/100/100/92 in French for performance, accessibility, best practices and SEO, respectively. The earlier French performance run during concurrent tests scored 72. The SEO deduction came from the auditor's origin-level `robots.txt` fetch under the site's restrictive CSP. These are local lab measurements.

## Acceptance map

| ID | Evidence |
| --- | --- |
| A01–A02 | Playwright checked directory redirects, deep links, navigation anchors, locale switches and release links with JavaScript disabled. Both bases returned real 404s for missing resources. Linked GitHub policies and release pages returned 200. |
| A03–A06 | Local Chromium and Firefox exercised the editor and site routes. The old worker returned editor HTML until explicit activation. The editor exported before reload, kept its manifest and offline shell, and completed prepared mixed OCR offline. The product site stayed out of editor Cache Storage. The fixture and preview share a loopback-only static server that opens files once per response. Offline reset preserved an independent same-origin cache and registration. |
| A07–A09 | Exact release API contract, downloaded bytes, both Authenticode statuses and manifest checked. Fixture tests reject unsafe metadata, inconsistent signing and malformed manifests. Offline generation uses the dated snapshot after network failure. Release tags must be semantic versions before they reach a fixed GitHub request URL, and refresh writes only a snapshot rebuilt from validated fields. |
| A10–A12 | English/French copy, metadata and editor indexing checked. Keyboard navigation, text reflow, axe, network isolation and estimated transfer tests passed. Manual screen-reader and device tests remain open. |
| A13 | All editor files match their Pages copies. The editor precache, released web ZIP and shipped SBOM contain no product site files or site test dependency. Electron continues to package `dist/`. The 21 release regression tests passed. |
| A14 | A read-only PR workflow builds and tests the production-like Pages assembly and uploads screenshots. Pages deployment is manual from `main` with the existing Pages environment gate. |
| A15 | Review screenshots, both README entry links, maintenance, launch copy and rollback guidance are complete. [Maintainer guide](../distribution/product-website.md) |
| A16 | Local lint, type checks, unit, release, browser and Electron checks passed. GitHub CI supplies independent Linux and Windows evidence for the PR. |
