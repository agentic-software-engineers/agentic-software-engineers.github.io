/**
 * The maps the site draws of a product, each a canvas page at /<kind>/<repo>. The docs list them after the product's
 * own pages, in the order a reader meets the product: the screens it shows, then the architecture behind them.
 */
import { existsSync } from "node:fs"

const kinds = [
  { kind: "screens", name: "Screens" },
  { kind: "architecture", name: "Architecture" },
]

/**
 * The maps of one product, read from the canvas pages the site has for it.
 * @returns {{ name: string, url: string }[]}
 */
export const maps = (repo) =>
  kinds.filter(({ kind }) => existsSync(`app/(canvas)/${kind}/${repo}/page.tsx`)).map(({ kind, name }) => ({ name, url: `/${kind}/${repo}` }))
