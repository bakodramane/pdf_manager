// Preview only. Serve the assembled directory on loopback with directory
// indexes and relative asset URLs under any safe GitHub Pages-style base.
import { createServer } from "node:http";
import { readFile, realpath, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = await realpath(fileURLToPath(new URL("../pages-dist/", import.meta.url)));
const port = Number(process.argv[2] || 4183);
const base = process.argv[3] || "/pdf_manager/";
if (!Number.isInteger(port) || port < 1 || port > 65535 || !/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base)) {
  throw new Error("Usage: serve-pages.mjs [port] [/base/path/]");
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".gz": "application/gzip",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const contains = (file) => file === root || file.startsWith(root + sep);

createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    if (!req.url.startsWith("/") || req.url.startsWith("//")) throw new Error("Invalid path");
    const { pathname, search } = new URL(req.url, "http://127.0.0.1");
    const path = decodeURIComponent(pathname);
    if (path.includes("\\") || path.includes("\0") || path.split("/").some((part) => part === "..")) {
      throw new Error("Invalid path");
    }
    if (path === base.slice(0, -1) || path.startsWith(base)) {
      let file = await realpath(resolve(root, path.slice(base.length)));
      if (!contains(file)) throw new Error("Outside output directory");
      if ((await stat(file)).isDirectory()) {
        if (!path.endsWith("/")) {
          res.writeHead(308, { Location: pathname + "/" + search }).end();
          return;
        }
        file = await realpath(resolve(file, "index.html"));
        if (!contains(file)) throw new Error("Outside output directory");
      }
      const body = await readFile(file);
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
        "Content-Length": body.length,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      }).end(req.method === "GET" ? body : undefined);
      return;
    }
  } catch {
    // Missing or unsafe paths have the same 404 response.
  }
  res.writeHead(404).end();
}).listen(port, "127.0.0.1", () => {
  console.log("Serving Pages at http://127.0.0.1:" + port + base);
});
