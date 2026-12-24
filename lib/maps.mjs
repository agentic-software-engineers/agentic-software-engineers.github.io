/**
 * The folders of a product's docs that link to the maps the site draws of it, each map a canvas page at /<kind>/<repo>.
 * The CLI folder closes with the screen map of the product's menu, and the Architecture folder holds one link to each
 * view of its architecture, in the order C4 reads them.
 */
import { existsSync, readFileSync } from "node:fs"

/** Whether the site has a canvas page at the given address under app/(canvas). */
const canvas = (route) => existsSync(`app/(canvas)/${route}/page.tsx`)

/** The screen map of the product's menu, when the site draws one. */
function screens(repo) {
  // Link the screen map of a product the site has one for
  if (!canvas(`screens/${repo}`)) return []
  return [{ name: "Screens", url: `/screens/${repo}` }]
}

/** Each view of the product's architecture, in C4 order, from the views scripts/architecture.mjs lays out. */
function architecture(repo) {
  // Link the views of a product the site draws an architecture of
  if (!canvas(`architecture/${repo}/[view]`)) return []
  const views = JSON.parse(readFileSync(".architecture/views.json", "utf8"))
  return views.map(({ id, title }) => ({ name: title, url: `/architecture/${repo}/${id}` }))
}

/**
 * The map folders of one product, each with the links it holds, leaving out a folder with no map to link.
 * @returns {{ folder: string, title: string, links: { name: string, url: string }[] }[]}
 */
export const mapFolders = (repo) =>
  [
    { folder: "cli", title: "CLI", links: screens(repo) },
    { folder: "architecture", title: "Architecture", links: architecture(repo) },
  ].filter(({ links }) => links.length)

/**
 * A product's docs with its map folders in place. Each folder keeps the title and pages the product gives it in
 * `own`, with its links after them. A product that names its pages lists each folder once, where it names the folder
 * or else after its own pages, and a product that names none lists every folder on its own.
 * @param {{ pages?: string[] }} meta The product's meta.json.
 * @param {{ folder: string, title: string, links: { name: string, url: string }[] }[]} folders The product's map folders.
 * @param {Record<string, { title?: string, pages?: string[] }>} own The meta.json the product brings for a map folder.
 */
export function withMaps(meta, folders, own) {
  const metas = folders.map(({ folder, title, links }) => {
    const given = own[folder] ?? {}
    const pages = [...new Set([...(given.pages ?? ["..."]), ...links.map(({ name, url }) => `[${name}](${url})`)])]
    return [folder, { title, ...given, pages }]
  })
  const pages = meta.pages && [...new Set([...meta.pages, ...folders.map(({ folder }) => folder)])]
  return { meta: { ...meta, pages }, folders: Object.fromEntries(metas) }
}
