import { expect, test } from "@playwright/test"

import { withMaps } from "../lib/maps.mjs"
import { product } from "./fixtures"

// The links to a product's maps follow its own pages, each one entry at the top of its docs.
test("the map links follow the product's own pages", () => {
  const meta = withMaps(product.meta, product.links)

  expect(meta.pages).toEqual(["index", "setup", "comparison", "[Screens](/screens/example)", "[Architecture](/architecture/example)"])
})

// A product that names no pages lists all of them, with the map links after them.
test("the map links follow every page of a product that names none", () => {
  const meta = withMaps({ title: product.meta.title }, product.links)

  expect(meta.pages).toEqual(["...", "[Screens](/screens/example)", "[Architecture](/architecture/example)"])
})

// A product's docs list each map link once, however often the links are added.
test("each map link stays listed once", () => {
  const meta = withMaps(withMaps(product.meta, product.links), product.links)

  expect(meta.pages).toEqual(["index", "setup", "comparison", "[Screens](/screens/example)", "[Architecture](/architecture/example)"])
})

// A product keeps its title and every other field of its meta.json.
test("the product keeps its own meta.json fields", () => {
  const meta = withMaps({ ...product.meta, description: "An example product." }, product.links)

  expect(meta).toMatchObject({ title: "Example", description: "An example product." })
})
