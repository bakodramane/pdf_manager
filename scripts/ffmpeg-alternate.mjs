// Pinned provenance check for Electron's non-proprietary-codec FFmpeg build.
//
// electron-builder.yml sets `downloadAlternateFFmpeg: true`, so packaging
// replaces Electron's default ffmpeg.dll (Chrome branding, proprietary_codecs
// = true) with the official `ffmpeg-v<electron>-win32-x64.zip` release asset
// (Chromium branding, proprietary_codecs = false). @electron/get verifies that
// archive against Electron's SHASUMS256.txt while downloading. This script
// adds an independent, reviewed pin so CI fails if the shipped ffmpeg.dll is
// not exactly the expected official file.
//
//   check-pin            pin is well formed and matches the installed Electron
//   verify <dll...>      each file is byte-identical to the pinned ffmpeg.dll
//   refresh              after an Electron upgrade: download the archive and
//                        SHASUMS256.txt from Electron's GitHub release, verify,
//                        and rewrite the pin (review the diff before committing)
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
export const PIN_PATH = resolve(root, "scripts", "ffmpeg-alternate.json");
const RELEASES = "https://github.com/electron/electron/releases/download/";
const RELEASE_ORIGIN = "https://github.com";
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const hex64 = /^[a-f0-9]{64}$/;

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

export function archiveName(version, platform = "win32", arch = "x64") {
  ensure(semver.test(version), `Invalid Electron version "${version}"`);
  return `ffmpeg-v${version}-${platform}-${arch}.zip`;
}

export function validatePin(pin) {
  ensure(pin && typeof pin === "object", "Invalid FFmpeg pin");
  const archive = archiveName(pin.electronVersion, pin.platform, pin.arch);
  ensure(pin.platform === "win32" && pin.arch === "x64", "Only win32-x64 is distributed");
  ensure(pin.archive === archive, "Pinned archive name does not match the Electron version");
  ensure(pin.archiveUrl === `${RELEASES}v${pin.electronVersion}/${archive}`, "Archive must come from Electron's official GitHub release");
  ensure(pin.shasumsUrl === `${RELEASES}v${pin.electronVersion}/SHASUMS256.txt`, "Checksums must come from Electron's official GitHub release");
  for (const key of ["archiveSha256", "dllSha256", "replacedDllSha256"]) ensure(hex64.test(pin[key] ?? ""), `Invalid ${key}`);
  ensure(pin.dllSha256 !== pin.replacedDllSha256, "Alternate and default FFmpeg digests must differ");
  ensure(pin.dll === "ffmpeg.dll" && Number.isSafeInteger(pin.dllBytes) && pin.dllBytes > 0, "Invalid DLL record");
  ensure(/^\d+\.\d+\.\d+\.\d+$/.test(pin.chromiumVersion ?? ""), "Invalid Chromium version");
  ensure(/^\d{4}-\d{2}-\d{2}$/.test(pin.verifiedOn ?? ""), "Invalid verifiedOn date");
  return pin;
}

export async function readPin(path = PIN_PATH) {
  return validatePin(JSON.parse(await readFile(path, "utf8")));
}

/** The pin must describe the Electron version actually installed from the lockfile. */
export async function checkPin(pin, installedVersion) {
  ensure(installedVersion === pin.electronVersion,
    `Electron ${installedVersion} is installed but scripts/ffmpeg-alternate.json pins ${pin.electronVersion}. `
    + "Run `node scripts/ffmpeg-alternate.mjs refresh`, review the new digests and commit them with the upgrade.");
}

/** Throws unless the bytes are the pinned alternate ffmpeg.dll. */
export function verifyDll(bytes, pin, label = "ffmpeg.dll") {
  const digest = sha256(bytes);
  ensure(digest !== pin.replacedDllSha256,
    `${label} is Electron's DEFAULT FFmpeg (proprietary codecs); downloadAlternateFFmpeg did not take effect`);
  ensure(bytes.length === pin.dllBytes && digest === pin.dllSha256,
    `${label} (${bytes.length} bytes, SHA-256 ${digest}) is not the pinned alternate FFmpeg (${pin.dllBytes} bytes, ${pin.dllSha256})`);
  return digest;
}

/** Parse Electron's SHASUMS256.txt (`<sha256> *<file>`). */
export function shasumFor(text, file) {
  const matches = text.split(/\r?\n/).map((line) => /^([a-f0-9]{64}) \*(.+)$/.exec(line.trim())).filter((m) => m && m[2] === file);
  ensure(matches.length === 1, `Expected exactly one SHASUMS256 entry for ${file}`);
  return matches[0][1];
}

/**
 * The only URLs this script may request: an Electron GitHub release asset for
 * a validated version. The version comes from node_modules (file data), so the
 * URL is rebuilt and checked rather than trusted.
 */
export function releaseUrl(version, file) {
  const tag = encodeURIComponent(`v${version}`);
  ensure(semver.test(version) && (file === "SHASUMS256.txt" || file === archiveName(version)), `Refusing to download ${file}`);
  const path = `/electron/electron/releases/download/${tag}/${encodeURIComponent(file)}`;
  const url = new URL(path, RELEASE_ORIGIN);
  ensure(url.origin === RELEASE_ORIGIN && url.pathname === path && url.search === "" && url.hash === "", "Refusing a non-Electron download URL");
  return url.href;
}

async function download(url, limit) {
  const parsed = new URL(url);
  ensure(parsed.origin === RELEASE_ORIGIN && parsed.pathname.startsWith("/electron/electron/releases/download/")
    && parsed.search === "" && parsed.hash === "", `Refusing to download from ${url}`);
  // Redirects to GitHub's release CDN are expected; integrity is enforced by SHASUMS256 and the pin.
  const response = await fetch(parsed.href, { redirect: "follow", signal: AbortSignal.timeout(120_000) });
  ensure(response.ok, `Download failed (${response.status}): ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  ensure(bytes.length <= limit, `Download exceeds ${limit} bytes: ${url}`);
  return bytes;
}

export async function refresh({ version, chromiumVersion, defaultDll, fetcher = download, today = new Date().toISOString().slice(0, 10) }) {
  const archive = archiveName(version);
  const archiveUrl = releaseUrl(version, archive);
  const shasumsUrl = releaseUrl(version, "SHASUMS256.txt");
  const shasums = (await fetcher(shasumsUrl, 1024 * 1024)).toString("utf8");
  const zip = await fetcher(archiveUrl, 64 * 1024 * 1024);
  const archiveSha256 = sha256(zip);
  ensure(archiveSha256 === shasumFor(shasums, archive), `${archive} does not match Electron's SHASUMS256.txt`);
  const { default: JSZip } = await import("jszip");
  const entries = await JSZip.loadAsync(zip);
  const names = Object.keys(entries.files).filter((name) => !entries.files[name].dir);
  ensure(names.length === 1 && names[0] === "ffmpeg.dll", `Unexpected archive contents: ${names.join(", ")}`);
  const dll = Buffer.from(await entries.file("ffmpeg.dll").async("uint8array"));
  return validatePin({
    electronVersion: version, chromiumVersion, platform: "win32", arch: "x64",
    archive, archiveUrl, archiveSha256, shasumsUrl,
    dll: "ffmpeg.dll", dllBytes: dll.length, dllSha256: sha256(dll),
    replacedDllSha256: sha256(defaultDll),
    licence: "LGPL-2.1-or-later",
    build: "Electron build/args/ffmpeg.gn: ffmpeg_branding = \"Chromium\", proprietary_codecs = false",
    source: `https://github.com/electron/electron/tree/v${version} (DEPS chromium_version ${chromiumVersion}); FFmpeg source: https://chromium.googlesource.com/chromium/third_party/ffmpeg`,
    verifiedOn: today,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, ...args] = process.argv.slice(2);
  try {
    const installed = JSON.parse(await readFile(resolve(root, "node_modules", "electron", "package.json"), "utf8")).version;
    if (command === "check-pin" && args.length === 0) {
      await checkPin(await readPin(), installed);
      console.log(`FFmpeg pin matches Electron ${installed}`);
    } else if (command === "verify" && args.length > 0) {
      const pin = await readPin();
      await checkPin(pin, installed);
      for (const file of args) console.log(`${file}: alternate FFmpeg verified (${verifyDll(await readFile(file), pin, file)})`);
    } else if (command === "refresh" && args.length === 2) {
      // args: <chromium version from Electron's DEPS> <path to the default ffmpeg.dll of this Electron version>
      const pin = await refresh({ version: installed, chromiumVersion: args[0], defaultDll: await readFile(args[1]) });
      await writeFile(PIN_PATH, `${JSON.stringify(pin, null, 2)}\n`);
      console.log(`Pinned ${pin.archive} (${pin.archiveSha256}); review scripts/ffmpeg-alternate.json before committing.`);
    } else {
      throw new Error("Usage: ffmpeg-alternate.mjs check-pin | verify <ffmpeg.dll...> | refresh <chromium-version> <default-ffmpeg.dll>");
    }
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
