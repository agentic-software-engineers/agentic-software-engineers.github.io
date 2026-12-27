/**
 * Draws the site's link preview cards from the brand tokens: each card is a 1200 by 630 PNG in app/previews with one
 * mark alone, centred inside the square that small previews crop to, on the dark theme's background from
 * app/globals.css, read through the brand colours. The ASE card shows the ASE mark, and each product with docs in
 * content/docs and a mark in public/brand/marks gets a card of its own, named after the product. The products with a
 * card go to app/previews/cards.json, which the site reads to pick a page's card. scripts/brand.mjs brings the marks
 * and the colours, and scripts/products.mjs the docs.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { ImageResponse } from "next/og.js"
import { createElement as h } from "react"
import sharp from "sharp"

const target = "app/previews"
const size = { width: 1200, height: 630 }
// Every mark covers the area of a 400 px square, within a box of 480 by 460, so marks of any shape weigh the same
const mark = { area: 400 * 400, width: 480, height: 460 }

/** The value of a CSS variable within a block of CSS, with a reference to another variable read through the brand colours. */
function cssVariable(css, variable) {
  const value = css.match(new RegExp(`--${variable}:\\s*([^;]+);`))?.[1].trim()
  const reference = value?.match(/^var\(--([\w-]+)\)$/)?.[1]
  // Read a reference through the brand colours, the source of every colour the theme names
  if (reference) return cssVariable(readFileSync("app/brand/colors.css", "utf8"), reference)
  // Require every colour the card draws to be named in the theme
  if (!value) throw new Error(`previews: no colour for --${variable}`)
  return value
}

/** The SVG of a mark with its viewBox cut to the shapes it draws, so its own padding leaves the size it takes untouched. */
async function trimmed(file) {
  const svg = readFileSync(file, "utf8").replace(/<svg[^>]*>/, (tag) => tag.replace(/ (width|height)="[^"]+"/g, ""))
  const [x, y, width] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number)
  const scale = 1024 / width
  const { info } = await sharp(Buffer.from(svg), { density: 72 * scale }).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true })
  const box = [x - info.trimOffsetLeft / scale, y - info.trimOffsetTop / scale, info.width / scale, info.height / scale]
  return { svg: svg.replace(/viewBox="[^"]+"/, `viewBox="${box.join(" ")}"`), aspect: box[2] / box[3] }
}

/** The width and height of a mark of the given aspect that covers the mark's area and stays within its box. */
function markSize(aspect) {
  const height = Math.min(Math.sqrt(mark.area / aspect), mark.height, mark.width / aspect)
  return { width: Math.round(height * aspect), height: Math.round(height) }
}

const background = cssVariable(readFileSync("app/globals.css", "utf8").match(/\.dark\s*\{[^}]*\}/)[0], "background")

/** The card of one mark: the mark alone in the middle of the card. */
async function card(file) {
  const { svg, aspect } = await trimmed(file)
  const image = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
  const element = h("div", { style: { display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background } }, h("img", { src: image, ...markSize(aspect) }))
  return Buffer.from(await new ImageResponse(element, size).arrayBuffer())
}

rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })
writeFileSync(`${target}/ase.png`, await card("app/brand/mark.svg"))
console.log(`previews: drew the ASE card to ${target}/ase.png`)

const products = readdirSync("content/docs", { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`public/brand/marks/${entry.name}.svg`))
  .map((entry) => entry.name)
// Draw each product's card from its mark
for (const product of products) writeFileSync(`${target}/${product}.png`, await card(`public/brand/marks/${product}.svg`))
writeFileSync(`${target}/cards.json`, `${JSON.stringify(products, null, 2)}\n`)
// Name the products whose cards were drawn, or that the ASE card stands alone
const drawn = products.length ? `drew the cards of ${products.join(", ")} to ${target}` : "kept the ASE card alone, as no product has a mark yet"
console.log(`previews: ${drawn}`)
