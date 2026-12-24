/**
 * Ends each product's docs in content/docs/<repo> on the folders that link to the maps the site draws of it. It runs
 * once scripts/products.mjs has brought in the docs and scripts/architecture.mjs has laid out the views.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { mapFolders, withMaps } from "../lib/maps.mjs"

const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined)
const write = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)

// Give each product's docs the folders of its maps
for (const repo of readdirSync("content/docs", { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)) {
  const target = `content/docs/${repo}`
  const folders = mapFolders(repo)
  // Leave the docs of a product the site draws no maps of as the product wrote them
  if (!folders.length) continue
  const own = Object.fromEntries(folders.map(({ folder }) => [folder, read(`${target}/${folder}/meta.json`)]))
  const docs = withMaps(read(`${target}/meta.json`) ?? {}, folders, own)
  write(`${target}/meta.json`, docs.meta)
  // Write each folder's meta.json, in a folder of its own when the product brings none
  for (const [folder, meta] of Object.entries(docs.folders)) {
    mkdirSync(`${target}/${folder}`, { recursive: true })
    write(`${target}/${folder}/meta.json`, meta)
  }
  console.log(`${repo}: ${folders.map(({ folder }) => folder).join(", ")} map folders`)
}
