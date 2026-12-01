# Architecture decision records

| # | Decision | Status |
|---|---|---|
| [0001](0001-app-protocol.md) | Serve the desktop renderer from a private `app://` scheme | Accepted |
| [0002](0002-runtime-libraries-as-dev-dependencies.md) | Keep bundled libraries in `devDependencies` | Accepted |
| [0003](0003-ocr-engine.md) | Tesseract.js (LSTM-only WASM) with bundled EN/FR models | Accepted |
| [0004](0004-compression.md) | Rewrite image XObjects in place; no silent rasterisation | Accepted |
| [0005](0005-unicode-fonts.md) | Standard fonts for EN/FR, full Noto Sans embedding otherwise | Accepted |
| [0006](0006-pdf-encryption.md) | PDF password protection | Deferred |
| [0007](0007-redaction.md) | Genuine redaction | Deferred |
| [0008](0008-digital-signatures.md) | Cryptographic PDF signatures | Deferred |
| [0009](0009-web-offline.md) | Web edition offline model | Accepted |

Later decisions are recorded in [docs/decisions/](../decisions/):

| # | Decision | Status |
|---|---|---|
| [ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md) | Ship Electron's non-proprietary FFmpeg build | Accepted |
