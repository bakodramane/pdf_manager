# Draft enquiry to the SignPath Foundation: FFmpeg and upstream binaries

Draft for the owner to review and send, either with the application or
before it. Nothing has been sent. Replace the placeholder and adapt as needed.

---

**Subject:** PDF Manager (Apache-2.0) — FFmpeg component and upstream DLL signing

Hello,

I maintain PDF Manager (<https://github.com/bakodramane/pdf_manager>), a
free, open-source PDF editor (Apache-2.0) built with Electron 45.5.0. Before
or alongside our application, I would like to confirm two points.

1. **FFmpeg.** Electron's default Windows runtime includes `ffmpeg.dll`
   built with proprietary codecs (H.264, AAC). PDF Manager plays no media, so
   our installer and portable builds ship Electron's official
   **non-proprietary** FFmpeg artefact instead
   (`ffmpeg-v45.5.0-win32-x64.zip`, Electron `build/args/ffmpeg.gn`:
   `ffmpeg_branding = "Chromium"`, `proprietary_codecs = false`).
   - The file is unmodified and checked against Electron's `SHASUMS256.txt`.
   - FFmpeg is LGPL-2.1-or-later, and the build includes the MP3 decoder,
     as Chromium does.
   - We attribute it in our third-party notices and SBOM, and point to
     Chromium's FFmpeg source.

   Is this component acceptable under the Foundation's conditions? Is our
   source-availability statement sufficient?

2. **Upstream binaries.** Our release includes unsigned upstream DLLs from
   Electron/Chromium (`ffmpeg.dll`, `vulkan-1.dll`, `vk_swiftshader.dll`,
   `dxcompiler.dll`, `electron_wer.dll`) and electron-builder's `elevate.exe`
   helper. Microsoft's `d3dcompiler_47.dll` keeps its Microsoft signature.
   We plan to sign only our own build outputs:
   - the application executable (Electron's runtime with our resources and
     fuses);
   - the generated NSIS uninstaller;
   - the installer and the portable executable.

   Upstream files would be left exactly as published. Is that the expected
   treatment, or do you require or allow anything different?

Details: decision record
<https://github.com/bakodramane/pdf_manager/blob/main/docs/decisions/ADR-001-ffmpeg-codec-compliance.md>
and artefact inventory
<https://github.com/bakodramane/pdf_manager/blob/main/docs/signing/SIGNABLE_ARTIFACT_INVENTORY.md>.

Thank you,
`<<OWNER: name and contact>>`

---

The links work once the FFmpeg pull request is merged into `main`.
