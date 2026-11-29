"use strict";
/**
 * Authenticode signing hook for electron-builder (win.signtoolOptions.sign).
 * electron-builder calls it for every file it would sign: the app
 * executable (after Electron fuses are applied), the generated NSIS
 * uninstaller, the elevate.exe helper, the NSIS installer and the portable
 * wrapper.
 *
 * Modes (PDFM_SIGN_MODE), configured only through CI environments:
 *
 *   (unset)               UNSIGNED development / clearly labelled preview.
 *   signtool              Provider-neutral local signing with Windows SDK
 *                         signtool (hardware token, cloud HSM dlib, ...):
 *     PDFM_SIGNTOOL=<path>        signtool.exe (default: "signtool" on PATH)
 *     PDFM_SIGNTOOL_ARGS=<json>   JSON array of certificate-selection
 *                                 arguments, e.g. ["/sha1","<thumbprint>"]
 *                                 (no passwords or keys)
 *     PDFM_TIMESTAMP_URL=<url>    RFC 3161 timestamp server (required)
 *   signpath-capture      SignPath stage 1 helper. Signs nothing; copies the
 *                         generated uninstaller to PDFM_SIGNPATH_CAPTURE_DIR
 *                         so it can be submitted to SignPath together with
 *                         the app executable.
 *   signpath-substitute   SignPath stage 2 helper. Signs nothing; replaces the
 *                         regenerated uninstaller with the SignPath-signed copy
 *                         from PDFM_SIGNPATH_SIGNED_DIR after proving that the
 *                         signed file is byte-identical apart from its
 *                         signature. The installer and portable wrapper are
 *                         left for the second SignPath request.
 *
 *   PDFM_REQUIRE_SIGNING=1  fail the build if signtool signing is not
 *                           configured (release workflow, signtool path).
 *
 * elevate.exe is an upstream electron-builder helper: it is never signed with
 * the project's certificate (see docs/signing/SIGNABLE_ARTIFACT_INVENTORY.md).
 * The hook never creates or uses a self-signed certificate.
 * See docs/signing/SIGNING_ARCHITECTURE.md.
 */
const { execFileSync } = require("child_process");
const { copyFile, mkdir, readFile, writeFile } = require("fs/promises");
const path = require("path");
const { pathToFileURL } = require("url");

const CAPTURED_UNINSTALLER = "Uninstall PDF Manager.exe";
const isUninstaller = (name) => /__uninstaller\.exe$/i.test(name);
const isOuterExecutable = (name) => /^PDF Manager-[0-9A-Za-z.+-]+-(Setup|portable)\.exe$/.test(name);
const isUpstreamHelper = (name) => name.toLowerCase() === "elevate.exe";

function signtoolSign(file) {
  const timestamp = process.env.PDFM_TIMESTAMP_URL;
  if (!timestamp || !/^https?:\/\//.test(timestamp)) {
    throw new Error("PDFM_TIMESTAMP_URL must be set to an RFC 3161 timestamp server URL.");
  }
  let selection;
  try {
    selection = JSON.parse(process.env.PDFM_SIGNTOOL_ARGS || "[]");
  } catch {
    throw new Error("PDFM_SIGNTOOL_ARGS must be a JSON array of strings.");
  }
  if (!Array.isArray(selection) || selection.some((a) => typeof a !== "string")) {
    throw new Error("PDFM_SIGNTOOL_ARGS must be a JSON array of strings.");
  }
  const signtool = process.env.PDFM_SIGNTOOL || "signtool";
  const description = ["/d", "PDF Manager", "/du", "https://github.com/bakodramane/pdf_manager"];
  execFileSync(signtool, ["sign", "/fd", "SHA256", "/tr", timestamp, "/td", "SHA256", ...description, ...selection, file], {
    stdio: "inherit",
  });
  // Fail closed: the file must verify under the default Authenticode policy.
  execFileSync(signtool, ["verify", "/pa", "/v", file], { stdio: "inherit" });
}

function requiredDirectory(variable) {
  const directory = process.env[variable];
  if (!directory) throw new Error(`${variable} must be set for PDFM_SIGN_MODE=${process.env.PDFM_SIGN_MODE}.`);
  return path.resolve(directory);
}

async function signpathStage(mode, file) {
  const name = path.basename(file);
  if (isUpstreamHelper(name) || isOuterExecutable(name)) {
    console.log(`  • ${mode}: ${name} is ${isUpstreamHelper(name) ? "an upstream helper (never signed)" : "signed by the distribution request"}; unchanged`);
    return;
  }
  if (!isUninstaller(name)) {
    throw new Error(`Unexpected file passed to the ${mode} signing hook: ${name}. The app executable is signed by the SignPath app request; package with --prepackaged.`);
  }
  if (mode === "signpath-capture") {
    const directory = requiredDirectory("PDFM_SIGNPATH_CAPTURE_DIR");
    await mkdir(directory, { recursive: true });
    // COPYFILE_EXCL: exactly one uninstaller per capture run.
    await copyFile(file, path.join(directory, CAPTURED_UNINSTALLER), require("fs").constants.COPYFILE_EXCL).catch((error) => {
      if (error.code === "EEXIST") throw new Error("An uninstaller was already captured; refusing to overwrite it.");
      throw error;
    });
    console.log(`  • signpath-capture: captured ${name} as ${CAPTURED_UNINSTALLER}`);
    return;
  }
  const signedPath = path.join(requiredDirectory("PDFM_SIGNPATH_SIGNED_DIR"), CAPTURED_UNINSTALLER);
  const { compareSignedToUnsigned } = await import(pathToFileURL(path.join(__dirname, "..", "scripts", "signing", "pe-signature.mjs")).href);
  const [generated, signed] = await Promise.all([readFile(file), readFile(signedPath)]);
  compareSignedToUnsigned(generated, signed); // throws unless identical apart from the signature
  await writeFile(file, signed);
  console.log(`  • signpath-substitute: embedded the SignPath-signed uninstaller (content verified) for ${name}`);
}

module.exports = async function sign(configuration) {
  const file = configuration.path;
  const required = process.env.PDFM_REQUIRE_SIGNING === "1";
  const mode = process.env.PDFM_SIGN_MODE;

  if (!mode) {
    if (required) {
      throw new Error(`Signing is required (PDFM_REQUIRE_SIGNING=1) but PDFM_SIGN_MODE is not set; refusing to produce ${file} unsigned.`);
    }
    console.log(`  • UNSIGNED (no signing configured): ${file}`);
    return;
  }
  // SHA-256 only (no legacy SHA-1 dual signature).
  if (configuration.hash && configuration.hash !== "sha256") return;
  if (mode === "signpath-capture" || mode === "signpath-substitute") return signpathStage(mode, file);
  if (mode !== "signtool") throw new Error(`Unknown PDFM_SIGN_MODE "${mode}".`);
  if (isUpstreamHelper(path.basename(file))) {
    console.log(`  • signtool: ${path.basename(file)} is an upstream helper; not signed with the project certificate`);
    return;
  }
  signtoolSign(file);
};
