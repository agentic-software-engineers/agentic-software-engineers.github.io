/**
 * Ends each product's docs in content/docs/<repo> on the links to the maps the site draws of it. It runs once
 * scripts/products.mjs has brought in the docs.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { mapLinks, withMaps } from "../lib/maps.mjs"

// Give each product's docs the links to its maps
for (const repo of readdirSync("content/docs", { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)) {
  const file = `content/docs/${repo}/meta.json`
  const links = mapLinks(repo)
  // Leave the docs of a product the site draws no maps of as the product wrote them
  if (!links.length) continue
  const meta = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
  writeFileSync(file, `${JSON.stringify(withMaps(meta, links), null, 2)}\n`)
  console.log(`${repo}: ${links.map(({ name }) => name).join(", ")} map links`)
}
