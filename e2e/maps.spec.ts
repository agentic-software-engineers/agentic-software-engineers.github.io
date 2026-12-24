import { expect, test } from "@playwright/test"

import { withMaps } from "../lib/maps.mjs"
import { product } from "./fixtures"

// A map folder the product brings keeps its own title and pages, with the links after them.
test("a map folder the product brings keeps its pages ahead of the links", () => {
  const { folders } = withMaps(product.meta, product.folders, { cli: product.cli })

  expect(folders.cli).toEqual({ title: "Command line", pages: ["commands", "[Screens](/screens/example)"] })
})

// A map folder the product lacks takes the site's title and every page it may gain, with the links after them.
test("a map folder the product lacks takes the site's title", () => {
  const { folders } = withMaps(product.meta, product.folders, {})

  expect(folders.cli).toEqual({ title: "CLI", pages: ["...", "[Screens](/screens/example)"] })
})

// A product that names no map folder lists them after its own pages, in the site's order.
test("the map folders follow the product's own pages", () => {
  const { meta } = withMaps(product.meta, product.folders, {})

  expect(meta.pages).toEqual(["index", "setup", "comparison", "cli", "architecture"])
})

// A product that names a map folder keeps it where it names it, once.
test("a map folder stays where the product names it", () => {
  const { meta } = withMaps({ ...product.meta, pages: ["index", "cli", "setup", "comparison"] }, product.folders, {})

  expect(meta.pages).toEqual(["index", "cli", "setup", "comparison", "architecture"])
})

// A map folder the site places last stays last, wherever the product names it.
test("a map folder placed last stays last", () => {
  const { meta } = withMaps({ ...product.meta, pages: ["index", "architecture", "setup", "comparison"] }, product.folders, {})

  expect(meta.pages).toEqual(["index", "setup", "comparison", "cli", "architecture"])
})
