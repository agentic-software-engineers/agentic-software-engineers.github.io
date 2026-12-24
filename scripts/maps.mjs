/**
 * Ends each product's docs in content/docs/<repo> on the folders that link to the maps the site draws of it. It runs
 * once scripts/products.mjs has brought in the docs and scripts/architecture.mjs has laid out the views. A folder the
 * product brings keeps its own pages ahead of the links, and the product lists each folder once.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { mapFolders } from "../lib/maps.mjs"

const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {})
const write = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)

// Give each product's docs the folders of its maps
for (const repo of readdirSync("content/docs", { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)) {
  const target = `content/docs/${repo}`
  const meta = read(`${target}/meta.json`)
  const folders = mapFolders(repo)
  // Write each folder's links after the pages the product gives it
  for (const { folder, title, links } of folders) {
    mkdirSync(`${target}/${folder}`, { recursive: true })
    const own = read(`${target}/${folder}/meta.json`)
    const pages = [...new Set([...(own.pages ?? ["..."]), ...links.map(({ name, url }) => `[${name}](${url})`)])]
    write(`${target}/${folder}/meta.json`, { title, ...own, pages })
  }
  // List each folder once among the product's pages, after the pages it names, when it names its pages
  if (meta.pages) write(`${target}/meta.json`, { ...meta, pages: [...new Set([...meta.pages, ...folders.map(({ folder }) => folder)])] })
  console.log(`${repo}: ${folders.map(({ folder }) => folder).join(", ") || "no"} map folders`)
}
