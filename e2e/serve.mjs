// Serve the exported site the way GitHub Pages does: a path finds its file, its .html, or its index.html,
// and anything else gets 404.html with status 404
import { createReadStream, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join } from "node:path"

const [root = "out", port = "3000"] = process.argv.slice(2)
const types = {
  ".css": "text/css",
  ".html": "text/html",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".json": "application/json",
  ".md": "text/markdown",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
}

const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile()

createServer((req, res) => {
  const path = join(root, decodeURIComponent(new URL(req.url, "http://site").pathname))
  const file = [path, `${path}.html`, join(path, "index.html")].find(isFile)
  const served = file ?? join(root, "404.html")
  res.writeHead(file ? 200 : 404, { "content-type": types[extname(served)] ?? "application/octet-stream" })
  createReadStream(served).pipe(res)
}).listen(Number(port))
