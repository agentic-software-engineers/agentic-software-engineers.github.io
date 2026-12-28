import { expect, test } from "@playwright/test"

import { apiVersion, checkDigest, checksums, loadList } from "../lib/o3s-web.mjs"
import { webRelease } from "./fixtures"

// A checksum list names the digest of every file it lists, by the file's name.
test("a checksum list names each file's digest", () => {
  const sums = checksums(webRelease.checksums)

  expect(Object.fromEntries(sums)).toEqual(webRelease.digests)
})

// A manifest of the API the site starts names the files a page loads, in its order.
test("a manifest of the site's API names the files to load", () => {
  const load = loadList({ ...webRelease.manifest, apiVersion })

  expect(load).toEqual(["loader.js", "module.js", "build.wasm"])
})

// A manifest of another API stops the build, naming both versions.
test("a manifest of another API stops the build", () => {
  const manifest = { ...webRelease.manifest, apiVersion: apiVersion + 1 }

  expect(() => loadList(manifest)).toThrow(`API ${apiVersion + 1}, the site starts API ${apiVersion}`)
})

// A manifest that names other than a loader, a module and a build stops the build.
test("a manifest without its three files stops the build", () => {
  const manifest = { ...webRelease.manifest, load: ["loader.js", "module.js"] }

  expect(() => loadList(manifest)).toThrow("names 2 files to load")
})

// A file whose digest matches the checksum list passes.
test("a file matching its checksum passes", () => {
  const sums = checksums(webRelease.checksums)

  expect(() => checkDigest("build.wasm", webRelease.digests["build.wasm"], sums)).not.toThrow()
})

// A file whose digest differs from the checksum list stops the build.
test("a file differing from its checksum stops the build", () => {
  const sums = checksums(webRelease.checksums)

  expect(() => checkDigest("build.wasm", webRelease.digests["loader.js"], sums)).toThrow("build.wasm reads as")
})

// A file the checksum list leaves out stops the build.
test("a file missing from the checksum list stops the build", () => {
  const sums = checksums(webRelease.checksums)

  expect(() => checkDigest("other.wasm", webRelease.digests["build.wasm"], sums)).toThrow("other.wasm stays outside")
})
