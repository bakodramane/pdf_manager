// Preview only. Serves the assembled directory on loopback with directory
// indexes and relative asset URLs under any safe GitHub Pages-style base.
import { constants } from "node:fs";
import { createServer } from "node:http";
import { open, realpath } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
  ".xml": "text/xml; charset=utf-8",
};

export async function createPagesServer(base, fixtureWorker) {
  if (!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base)) throw new Error("Expected a slash-terminated Pages base");
  const root = await realpath(fileURLToPath(new URL("../pages-dist/", import.meta.url)));

  return createServer(async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    try {
      if (!req.url.startsWith("/") || req.url.startsWith("//")) throw new Error("Invalid path");
      const { pathname, search } = new URL(req.url, "http://127.0.0.1");
      const path = decodeURIComponent(pathname);
      if (path.includes("\\") || path.includes("\0") || path.split("/").some((part) => part === "..")) {
        throw new Error("Invalid path");
      }
      const worker = fixtureWorker?.(path);
      if (worker !== undefined) {
        res.writeHead(200, { "Content-Type": types[".js"], "Cache-Control": "no-store" })
          .end(req.method === "GET" ? worker : undefined);
        return;
      }
      if (path === base.slice(0, -1) || path.startsWith(base)) {
        const directoryRequest = path.endsWith("/");
        const candidate = resolve(root, path.slice(base.length), directoryRequest ? "index.html" : "");
        const file = await realpath(candidate);
        if (file !== root && !file.startsWith(root + sep)) throw new Error("Outside output directory");
        const redirect = () => res.writeHead(308, { Location: pathname + "/" + search }).end();
        const handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0)).catch((error) => {
          if (error.code !== "EISDIR" || directoryRequest) throw error;
          redirect();
        });
        if (!handle) return;
        try {
          const entry = await handle.stat();
          if (entry.isDirectory() && !directoryRequest) {
            redirect();
            return;
          }
          if (!entry.isFile()) throw new Error("Expected a regular file");
          const body = req.method === "GET" ? await handle.readFile() : undefined;
          res.writeHead(200, {
            "Content-Type": types[extname(file)] || "application/octet-stream",
            "Content-Length": body?.length ?? entry.size,
            "Cache-Control": "no-cache",
            "X-Content-Type-Options": "nosniff",
          }).end(body);
          return;
        } finally {
          await handle.close();
        }
      }
    } catch {
      // Missing or unsafe paths have the same 404 response.
      if (res.headersSent) return;
    }
    res.writeHead(404).end();
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.argv[2] || 4183);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid preview port");
  const base = process.argv[3] || "/pdf_manager/";
  const server = await createPagesServer(base);
  server.listen(port, "127.0.0.1", () => {
    console.log("Serving Pages at http://127.0.0.1:" + port + base);
  });
}
