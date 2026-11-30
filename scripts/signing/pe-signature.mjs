// Minimal Portable Executable (PE) inspection for the signing pipeline.
//
// Authenticode signing of a PE file changes exactly three things:
//   1. the optional-header CheckSum field (4 bytes),
//   2. the IMAGE_DIRECTORY_ENTRY_SECURITY data directory entry (8 bytes),
//   3. the attribute certificate table appended at the end of the file,
//      preceded by up to 7 zero bytes of alignment padding.
// `compareSignedToUnsigned` proves that a file returned by a signing service
// is the submitted file plus a signature and nothing else. It does NOT
// validate the signature cryptographically; Windows verification
// (scripts/signing/verify-signatures.ps1) does that.
import { lstat, readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_PE_BYTES = 1024 * 1024 * 1024; // 1 GiB: far above any PDF Manager executable
const WIN_CERT_REVISION_2_0 = 0x0200;
const WIN_CERT_TYPE_PKCS_SIGNED_DATA = 0x0002;

function fail(reason) {
  throw new Error(reason);
}

/** Parse the header fields the comparison needs; reject anything unexpected. */
export function inspectPe(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 0x40) fail("Not a PE file: too small");
  if (buffer.length > MAX_PE_BYTES) fail("PE file exceeds the size limit");
  if (buffer.readUInt16LE(0) !== 0x5a4d) fail("Not a PE file: missing MZ header");
  const peOffset = buffer.readUInt32LE(0x3c);
  if (peOffset < 0x40 || peOffset + 24 > buffer.length) fail("Not a PE file: invalid PE header offset");
  if (buffer.readUInt32LE(peOffset) !== 0x00004550) fail("Not a PE file: missing PE signature");
  const optionalSize = buffer.readUInt16LE(peOffset + 20);
  const optional = peOffset + 24;
  if (optional + optionalSize > buffer.length) fail("Truncated optional header");
  const magic = buffer.readUInt16LE(optional);
  let format;
  let rvaCountOffset;
  let directories;
  if (magic === 0x10b) {
    format = "PE32";
    rvaCountOffset = optional + 92;
    directories = optional + 96;
  } else if (magic === 0x20b) {
    format = "PE32+";
    rvaCountOffset = optional + 108;
    directories = optional + 112;
  } else {
    fail("Unsupported optional header magic");
  }
  if (directories > optional + optionalSize) fail("Optional header too small for data directories");
  const directoryCount = buffer.readUInt32LE(rvaCountOffset);
  if (directoryCount < 5) fail("PE file has no security data directory");
  const certDirectoryOffset = directories + 4 * 8;
  if (certDirectoryOffset + 8 > optional + optionalSize) fail("Security directory outside the optional header");
  const certOffset = buffer.readUInt32LE(certDirectoryOffset);
  const certSize = buffer.readUInt32LE(certDirectoryOffset + 4);
  if ((certOffset === 0) !== (certSize === 0)) fail("Inconsistent security directory entry");
  if (certSize) {
    if (certOffset % 8 !== 0) fail("Certificate table is not 8-byte aligned");
    if (certOffset + certSize !== buffer.length) fail("Certificate table must end at the end of the file");
    if (certSize < 8) fail("Certificate table too small");
    const length = buffer.readUInt32LE(certOffset);
    if (length < 8 || length > certSize) fail("Invalid WIN_CERTIFICATE length");
    if (buffer.readUInt16LE(certOffset + 4) !== WIN_CERT_REVISION_2_0
      || buffer.readUInt16LE(certOffset + 6) !== WIN_CERT_TYPE_PKCS_SIGNED_DATA) {
      fail("Certificate table is not a PKCS#7 Authenticode signature");
    }
  }
  return { format, checksumOffset: optional + 64, certDirectoryOffset, certOffset, certSize, signed: certSize > 0 };
}

/** File content with signature-dependent fields zeroed and the signature removed. */
function signableContent(buffer, info) {
  const end = info.signed ? info.certOffset : buffer.length;
  const copy = Buffer.from(buffer.subarray(0, end));
  copy.fill(0, info.checksumOffset, info.checksumOffset + 4);
  copy.fill(0, info.certDirectoryOffset, info.certDirectoryOffset + 8);
  return copy;
}

/**
 * Throws unless `signed` equals `unsigned` plus one embedded Authenticode
 * signature. `unsigned` must carry no signature (fail closed on re-signing).
 */
export function compareSignedToUnsigned(unsigned, signed) {
  const before = inspectPe(unsigned);
  const after = inspectPe(signed);
  if (before.signed) fail("The submitted file already carries a signature");
  if (!after.signed) fail("The returned file carries no Authenticode signature");
  if (before.format !== after.format || before.checksumOffset !== after.checksumOffset
    || before.certDirectoryOffset !== after.certDirectoryOffset) {
    fail("PE headers differ between the submitted and returned files");
  }
  const original = signableContent(unsigned, before);
  const returned = signableContent(signed, after);
  const padding = returned.length - original.length;
  if (padding < 0 || padding > 7) fail("Signed file content length differs from the submitted file");
  if (!returned.subarray(0, original.length).equals(original)) {
    fail("Signed file content differs from the submitted file");
  }
  if (returned.subarray(original.length).some((byte) => byte !== 0)) fail("Unexpected non-zero alignment padding");
  return { format: after.format, signatureBytes: after.certSize, padding };
}

async function regularFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const names = [];
  for (const entry of entries) {
    if (!entry.isFile()) fail(`Unexpected non-regular entry in ${directory}: ${entry.name}`);
    names.push(entry.name);
  }
  return names.sort();
}

/** Compare two flat directories that must contain exactly the same file names. */
export async function compareDirectories(unsignedDirectory, signedDirectory, expected) {
  const unsignedNames = await regularFiles(unsignedDirectory);
  const signedNames = await regularFiles(signedDirectory);
  if (JSON.stringify(unsignedNames) !== JSON.stringify(signedNames)) {
    fail(`File sets differ: submitted [${unsignedNames.join(", ")}], returned [${signedNames.join(", ")}]`);
  }
  if (expected && JSON.stringify([...expected].sort()) !== JSON.stringify(unsignedNames)) {
    fail(`Unexpected file set [${unsignedNames.join(", ")}]; expected [${[...expected].sort().join(", ")}]`);
  }
  const results = [];
  for (const name of unsignedNames) {
    for (const path of [join(unsignedDirectory, name), join(signedDirectory, name)]) {
      const stat = await lstat(path);
      if (!stat.isFile() || stat.size === 0) fail(`Not a non-empty regular file: ${path}`);
    }
    const result = compareSignedToUnsigned(await readFile(join(unsignedDirectory, name)), await readFile(join(signedDirectory, name)));
    results.push({ name, ...result });
  }
  if (!results.length) fail("No files to compare");
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, ...args] = process.argv.slice(2);
  try {
    if (command === "inspect" && args.length === 1) {
      console.log(JSON.stringify(inspectPe(await readFile(args[0]))));
    } else if (command === "compare" && args.length === 2) {
      console.log(JSON.stringify(compareSignedToUnsigned(await readFile(args[0]), await readFile(args[1]))));
    } else if (command === "compare-dir" && args.length >= 2) {
      const [unsignedDirectory, signedDirectory, ...expected] = args;
      for (const result of await compareDirectories(unsignedDirectory, signedDirectory, expected.length ? expected : undefined)) {
        console.log(`${result.name}: returned file = submitted file + ${result.signatureBytes}-byte signature`);
      }
    } else {
      fail("Usage: pe-signature.mjs inspect <file> | compare <unsigned> <signed> | compare-dir <unsignedDir> <signedDir> [expected names...]");
    }
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
