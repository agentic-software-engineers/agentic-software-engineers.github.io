/**
 * The links from a product's docs to the canvas pages the site draws of it, each a page of its own at /<kind>/<repo>.
 * The docs hold them in one folder of links after the product's own pages, sorted by name.
 */
import { existsSync } from "node:fs"

/* The canvas pages the site draws of a product, each by its kind and the name its link carries */
const maps = [
  { kind: "architecture", name: "Architecture" },
  { kind: "screens", name: "Screens" },
  { kind: "terminal", name: "Demo" },
]

/** The folder of a product's docs that holds the links to its canvas pages, and the title the sidebar gives it. */
export const mapFolder = { folder: "interactive", title: "Interactive" }

/**
 * The links to the canvas pages the site draws of one product, sorted by name.
 * @returns {{ name: string, url: string }[]}
 */
export const mapLinks = (repo) =>
  maps
    .filter(({ kind }) => existsSync(`app/(canvas)/${kind}/${repo}/page.tsx`))
    .map(({ kind, name }) => ({ name, url: `/${kind}/${repo}` }))
    .sort((a, b) => a.name.localeCompare(b.name))

/**
 * A product's docs with the folder of links to its canvas pages after its own pages: the product's meta.json naming
 * the folder once, and the folder's own meta.json with its title and links.
 * @param {Record<string, unknown> & { pages?: string[] }} meta The product's meta.json.
 * @param {{ name: string, url: string }[]} links The links to the product's canvas pages.
 */
export function withMaps(meta, links) {
  const pages = [...new Set([...(meta.pages ?? ["..."]), mapFolder.folder])]
  return { meta: { ...meta, pages }, folder: { title: mapFolder.title, pages: links.map(({ name, url }) => `[${name}](${url})`) } }
}
