/**
 * Ends each product's docs in content/docs/<repo> on the folder of links to the canvas pages the site draws of it. It
 * runs once scripts/products.mjs has brought in the docs.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { mapFolder, mapLinks, withMaps } from "../lib/maps.mjs"

const write = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)

// Give each product's docs the folder of links to its canvas pages
for (const repo of readdirSync("content/docs", { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)) {
  const file = `content/docs/${repo}/meta.json`
  const links = mapLinks(repo)
  // Leave the docs of a product the site draws no canvas pages of as the product wrote them
  if (!links.length) continue
  const docs = withMaps(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}, links)
  write(file, docs.meta)
  mkdirSync(`content/docs/${repo}/${mapFolder.folder}`, { recursive: true })
  write(`content/docs/${repo}/${mapFolder.folder}/meta.json`, docs.folder)
  console.log(`${repo}: ${links.map(({ name }) => name).join(", ")} in ${mapFolder.title}`)
}
