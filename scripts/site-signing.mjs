// Code-signing programme status shown on the product website. Single source:
// website/data/code-signing.json, reviewed by the maintainer. The SignPath
// acknowledgement can only render when the status is "active" AND the
// promoted release's Windows executables are recorded as signed-verified, so
// the site cannot imply sponsorship or signing that has not happened.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../website/data/code-signing.json", import.meta.url));
export const SIGNING_STATUSES = ["preparing", "applied", "accepted", "active"];

export function validateSigning(data, release) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid code-signing status file");
  const keys = Object.keys(data).sort().join(",");
  if (keys !== "programme,status,updatedOn") throw new Error("Code-signing status must contain exactly programme, status and updatedOn");
  if (data.programme !== "SignPath Foundation") throw new Error("Unknown code-signing programme");
  if (!SIGNING_STATUSES.includes(data.status)) throw new Error(`Unknown code-signing status "${data.status}"`);
  if (typeof data.updatedOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.updatedOn)
    || new Date(data.updatedOn + "T00:00:00Z").toISOString().slice(0, 10) !== data.updatedOn) {
    throw new Error("Invalid code-signing updatedOn date");
  }
  const windows = release.assets.filter((asset) => asset.signing);
  const signed = windows.length === 2 && windows.every((asset) => asset.signing.status === "signed-verified");
  if (data.status === "active" && !signed) {
    throw new Error("Code-signing status \"active\" requires a promoted release whose Windows executables are signed-verified");
  }
  return { programme: data.programme, status: data.status, updatedOn: data.updatedOn, acknowledge: data.status === "active" && signed };
}

export async function readSigning(release) {
  return validateSigning(JSON.parse(await readFile(source, "utf8")), release);
}
