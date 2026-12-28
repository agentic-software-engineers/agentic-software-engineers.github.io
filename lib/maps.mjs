/**
 * The links from a product's docs to the maps the site draws of it, each a canvas page of its own at /<kind>/<repo>
 * that the docs list as one entry after the product's own pages.
 */
import { existsSync } from "node:fs"

/* The maps the site draws, in the order the docs list them: the screen map of a product's menu, then its architecture */
const maps = [
  { kind: "screens", name: "Screens" },
  { kind: "architecture", name: "Architecture" },
]

/**
 * The links to the maps the site draws of one product, each to its canvas page under app/(canvas).
 * @returns {{ name: string, url: string }[]}
 */
export const mapLinks = (repo) =>
  maps.filter(({ kind }) => existsSync(`app/(canvas)/${kind}/${repo}/page.tsx`)).map(({ kind, name }) => ({ name, url: `/${kind}/${repo}` }))

/**
 * A product's meta.json with a link to each of its maps after its own pages, listed once each. A product that names
 * no pages keeps every page it has ahead of the links.
 * @param {Record<string, unknown> & { pages?: string[] }} meta The product's meta.json.
 * @param {{ name: string, url: string }[]} links The links to the product's maps.
 */
export function withMaps(meta, links) {
  const items = links.map(({ name, url }) => `[${name}](${url})`)
  return { ...meta, pages: [...new Set([...(meta.pages ?? ["..."]), ...items])] }
}
