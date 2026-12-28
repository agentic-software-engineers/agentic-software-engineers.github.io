import { expect, test } from "@playwright/test"

import { withMaps } from "../lib/maps.mjs"
import { product } from "./fixtures"

// The Interactive folder follows the product's own pages, one entry at the top of its docs.
test("the Interactive folder follows the product's own pages", () => {
  const { meta } = withMaps(product.meta, product.links)

  expect(meta.pages).toEqual(["index", "setup", "comparison", "interactive"])
})

// The Interactive folder follows the folder group that gathers a product's own pages.
test("the Interactive folder follows the group of the product's pages", () => {
  const { meta } = withMaps(product.grouped, product.links)

  expect(meta.pages).toEqual(["(guide)", "interactive"])
})

// A product that names no pages lists all of them, with the Interactive folder after them.
test("the Interactive folder follows every page of a product that names none", () => {
  const { meta } = withMaps({ title: product.meta.title }, product.links)

  expect(meta.pages).toEqual(["...", "interactive"])
})

// The Interactive folder carries its title and one link to each map, in the order given.
test("the Interactive folder holds one link to each map", () => {
  const { folder } = withMaps(product.meta, product.links)

  expect(folder).toEqual({ title: "Interactive", pages: ["[Architecture](/architecture/example)", "[Screens](/screens/example)"] })
})

// A product's docs list the Interactive folder once, however often the links are added.
test("the Interactive folder stays listed once", () => {
  const { meta } = withMaps(withMaps(product.meta, product.links).meta, product.links)

  expect(meta.pages).toEqual(["index", "setup", "comparison", "interactive"])
})

// A product keeps its title and every other field of its meta.json.
test("the product keeps its own meta.json fields", () => {
  const { meta } = withMaps({ ...product.meta, description: "An example product." }, product.links)

  expect(meta).toMatchObject({ title: "Example", description: "An example product." })
})
