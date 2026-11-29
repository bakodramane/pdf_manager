import { constants } from "node:fs";
import { copyFile, lstat, mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { EDITOR, readRelease } from "./site-release.mjs";
import { render } from "./site-template.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const website = join(root, "website");
const dist = join(root, "dist");
const site = join(root, "website-dist");
const pages = join(root, "pages-dist");

async function inspect(path) {
  const entry = await lstat(path);
  if (entry.isFile()) return "file";
  if (entry.isDirectory()) return "directory";
  throw new Error("Expected a regular file or directory: " + path);
}

async function copyTree(source, destination) {
  if (await inspect(source) === "directory") {
    await mkdir(destination);
    for (const name of await readdir(source)) {
      await copyTree(join(source, name), join(destination, name));
    }
  } else {
    await copyFile(source, destination, constants.COPYFILE_EXCL);
  }
}

async function replaceOutput(output, build) {
  const temporary = output + "-staging";
  await mkdir(temporary); // Exclusive; refuse concurrent builds or unrecovered staging.
  const result = join(temporary, "output");
  const previous = join(temporary, "previous");
  let canClean = true;
  try {
    await build(result);
    const old = await lstat(output).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (old) {
      if (!old.isDirectory()) throw new Error("Refusing to replace a non-directory: " + output);
      await rename(output, previous);
      canClean = false;
    }
    try {
      await rename(result, output);
    } catch (error) {
      if (old) await rename(previous, output);
      canClean = true;
      throw error;
    }
    canClean = true;
  } finally {
    if (canClean) await rm(temporary, { recursive: true, force: true });
  }
}

export async function buildSite() {
  if (await inspect(website) !== "directory" || await inspect(join(website, "data")) !== "directory"
    || await inspect(join(website, "data", "release.json")) !== "file"
    || await inspect(join(root, "public")) !== "directory"
    || await inspect(join(root, "public", "icon.png")) !== "file") {
    throw new Error("Invalid product site source tree");
  }
  const release = await readRelease();
  await replaceOutput(site, async (output) => {
    await mkdir(join(output, "fr"), { recursive: true });
    await copyTree(join(website, "assets"), join(output, "assets"));
    await copyTree(join(root, "public", "icon.png"), join(output, "assets", "icon.png"));
    for (const [lang, target] of [["en", output], ["fr", join(output, "fr")]]) {
      await writeFile(join(target, "index.html"), render(lang, release), { flag: "wx" });
    }
    const urls = ["site/", "site/fr/"].map((route) => "<url><loc>" + EDITOR + route + "</loc></url>").join("");
    await writeFile(join(output, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + "</urlset>\n", { flag: "wx" });
  });
}

export async function assemblePages() {
  if (await inspect(dist) !== "directory" || await inspect(site) !== "directory") {
    throw new Error("Build the editor and product site before assembly");
  }
  for (const entry of ["index.html", "sw.js", "manifest.webmanifest"]) {
    if (await inspect(join(dist, entry)) !== "file") throw new Error("Expected an editor file: " + entry);
  }
  if ((await readdir(dist)).some((name) => name.toLowerCase() === "site")) {
    throw new Error("Editor output collides with the reserved Pages site directory");
  }
  await replaceOutput(pages, async (output) => {
    await copyTree(dist, output);
    await copyTree(site, join(output, "site"));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const action = process.argv[2];
  if (action === "site") await buildSite();
  else if (action === "pages") await assemblePages();
  else throw new Error("Usage: build-site.mjs site|pages");
}
