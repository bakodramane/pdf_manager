// Exact file contracts for the two SignPath signing requests, shared by the
// signing workflow, the artifact-configuration templates and the tests.
// Staging copies only allow-listed files and rejects anything unexpected.
import { constants } from "node:fs";
import { copyFile, lstat, mkdir, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { assetNames } from "../release-assets.mjs";

export const APP_EXECUTABLE = "PDF Manager.exe";
export const UNINSTALLER = "Uninstall PDF Manager.exe";
export const APP_REQUEST_FILES = [APP_EXECUTABLE, UNINSTALLER];

/** electron-builder output names of the two final executables (before release renaming). */
export function distributionRequestFiles(version) {
  return assetNames(version, "true").windows; // validates the version format
}

async function regularFile(path) {
  const stat = await lstat(path).catch(() => null);
  if (!stat?.isFile() || stat.size === 0) throw new Error(`Expected a non-empty regular file: ${path}`);
}

async function exactDirectory(directory, expected) {
  const names = (await readdir(directory)).sort();
  const wanted = [...expected].sort();
  if (JSON.stringify(names) !== JSON.stringify(wanted)) {
    throw new Error(`Unexpected contents of ${directory}: [${names.join(", ")}]; expected [${wanted.join(", ")}]`);
  }
  for (const name of names) await regularFile(join(directory, name));
}

async function copyExact(pairs, output) {
  await mkdir(output); // refuse to reuse a stale directory
  for (const [source, name] of pairs) {
    await regularFile(source);
    await copyFile(source, join(output, name), constants.COPYFILE_EXCL);
  }
  await exactDirectory(output, pairs.map(([, name]) => name));
}

/** Request 1 input: the app executable from win-unpacked plus the captured uninstaller. */
export async function stageApp(unpacked, capture, output) {
  await exactDirectory(capture, [UNINSTALLER]);
  await copyExact([[join(unpacked, APP_EXECUTABLE), APP_EXECUTABLE], [join(capture, UNINSTALLER), UNINSTALLER]], output);
}

/** Request 2 input: exactly the two final executables built by electron-builder. */
export async function stageDistribution(release, version, output) {
  const names = distributionRequestFiles(version);
  await copyExact(names.map((name) => [join(release, name), name]), output);
}

/** Verified signed executables, under their release-workflow names (signed contract). */
export async function finalizeDistribution(signed, version, output) {
  const names = distributionRequestFiles(version);
  await exactDirectory(signed, names);
  await copyExact(names.map((name) => [join(signed, name), name]), output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, ...args] = process.argv.slice(2);
  try {
    if (command === "stage-app" && args.length === 3) await stageApp(...args);
    else if (command === "stage-distribution" && args.length === 3) await stageDistribution(...args);
    else if (command === "finalize" && args.length === 3) await finalizeDistribution(...args);
    else if (command === "expect" && args.length === 3) {
      const [kind, directory, version] = args;
      await exactDirectory(directory, kind === "app" ? APP_REQUEST_FILES : distributionRequestFiles(version));
    } else {
      throw new Error("Usage: artifacts.mjs stage-app <win-unpacked> <capture> <out> | stage-distribution <release> <version> <out> | finalize <signed> <version> <out> | expect app|distribution <dir> <version>");
    }
    console.log(`Signing artefacts: ${command} passed`);
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
