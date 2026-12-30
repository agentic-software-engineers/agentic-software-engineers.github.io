import { expect, test } from "@playwright/test"

import { checkHosts, hosts } from "../lib/hosts.mjs"
import { hostSite } from "./fixtures"

// Every host the site may publish to names the source of its limits.
test("every host names the source of its limits", () => {
  const unsourced = hosts.filter(({ source }) => !source.startsWith("https://"))

  expect(hosts.length).toBeGreaterThan(0)
  expect(unsourced).toEqual([])
})

// A site within a host's limits passes.
test("a site within a host's limits passes", () => {
  const problems = checkHosts(hostSite.files, [hostSite.host])

  expect(problems).toEqual([])
})

// A site larger than a host serves fails, naming the host and its source.
test("a site larger than a host serves fails", () => {
  const files = [...hostSite.files, { path: "more.wasm", size: 95 }, ...Array.from({ length: 9 }, (_, i) => ({ path: `page-${i}.html`, size: 90 }))]

  const problems = checkHosts(files, [hostSite.host])

  expect(problems).toEqual(["the site holds 1055 bytes, Example host serves up to 1000 (https://example.com/limits)"])
})

// A file larger than a host serves fails, naming the file, the host and its source.
test("a file larger than a host serves fails", () => {
  const files = [...hostSite.files, { path: "large.wasm", size: 101 }]

  const problems = checkHosts(files, [hostSite.host])

  expect(problems).toEqual(["large.wasm holds 101 bytes, Example host serves files up to 100 (https://example.com/limits)"])
})

// A site of more files than a host serves fails, naming the count, the host and its source.
test("a site of more files than a host serves fails", () => {
  const files = Array.from({ length: 21 }, (_, i) => ({ path: `page-${i}.html`, size: 1 }))

  const problems = checkHosts(files, [hostSite.host])

  expect(problems).toEqual(["the site holds 21 files, Example host serves up to 20 (https://example.com/limits)"])
})
