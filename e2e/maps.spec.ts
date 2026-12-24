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

// The product lists each map folder once, where it names it, and the others after its own pages.
test("the product lists each map folder once", () => {
  const { meta } = withMaps(product.meta, product.folders, {})

  expect(meta.pages).toEqual(["index", "cli", "guide", "architecture"])
})
