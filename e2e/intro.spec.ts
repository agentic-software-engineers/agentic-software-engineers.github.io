import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { expect, test } from "@playwright/test"

import { firstPage, introFile } from "../lib/intro.mjs"
import { docsFolder } from "./fixtures"

/** A fresh folder of docs holding the introduction at the given path inside it. */
function docsWith(path: string) {
  const docs = mkdtempSync(join(tmpdir(), "docs-"))
  mkdirSync(join(docs, path, ".."), { recursive: true })
  writeFileSync(join(docs, path), docsFolder.intro)
  return docs
}

// A product's introduction sits at the top of its docs.
test("the introduction sits at the top of a product's docs", () => {
  const docs = docsWith("index.mdx")

  const file = introFile(docs)

  expect(file).toBe(`${docs}/index.mdx`)
})

// A product's introduction sits in the folder group that gathers its own pages.
test("the introduction sits in the group of a product's pages", () => {
  const docs = docsWith("(guide)/index.mdx")

  const file = introFile(docs)

  expect(file).toBe(`${docs}/(guide)/index.mdx`)
})

// A product's folder in the docs tree opens at its own page.
test("a product's folder opens at its own page", () => {
  const page = firstPage(docsFolder.indexed)

  expect(page?.url).toBe("/docs/example")
})

// A product's folder that lists its pages at its top opens at the first of them.
test("a product's folder opens at its first page", () => {
  const page = firstPage(docsFolder.flat)

  expect(page?.url).toBe("/docs/example")
})

// A product's folder that gathers its pages in a group opens at the group's first page.
test("a product's folder opens at the first page of its group", () => {
  const page = firstPage(docsFolder.grouped)

  expect(page?.url).toBe("/docs/example")
})
