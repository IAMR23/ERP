/* global process, URL */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve("dist");
const port = Number(process.env.WEB_PORT ?? 4173);

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"]
]);

function fileFor(url) {
  const pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const candidate = normalize(join(root, pathname));
  if (!candidate.startsWith(root)) {
    return null;
  }
  try {
    const stat = statSync(candidate);
    if (stat.isFile()) {
      return candidate;
    }
  } catch {
    // Fall through to SPA shell.
  }
  return join(root, "index.html");
}

createServer((request, response) => {
  const file = fileFor(request.url ?? "/");
  if (!file) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  response.setHeader("Content-Type", contentTypes.get(extname(file)) ?? "application/octet-stream");
  createReadStream(file)
    .on("error", () => {
      response.writeHead(404);
      response.end("Not found");
    })
    .pipe(response);
}).listen(port, "0.0.0.0");
