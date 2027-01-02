import type { Folder, Item } from "fumadocs-core/page-tree"

import { apiVersion } from "../lib/o3s-web.mjs"

/** The example product the tests of the docs' map links build on, with names that stand for any product. */
export const product = {
  meta: { title: "Example", pages: ["index", "setup", "comparison"] },
  grouped: { title: "Example", pages: ["(guide)"] },
  links: [
    { name: "Architecture", url: "/architecture/example" },
    { name: "Screens", url: "/screens/example" },
  ],
}

/** The pages of the example product, each as its folder in the docs tree lists it. */
const pages: Record<"introduction" | "setup" | "screens", Item> = {
  introduction: { type: "page", name: "Introduction", url: "/docs/example" },
  setup: { type: "page", name: "Setup", url: "/docs/example/setup" },
  screens: { type: "page", name: "Screens", url: "/screens/example" },
}

/**
 * The example product's folder in the docs tree, the tests of where a product's docs open build on: with a page of its
 * own, with its pages at its top, and with its pages gathered in a Guide folder ahead of its Interactive folder.
 */
export const docsFolder: { intro: string; indexed: Folder; flat: Folder; grouped: Folder } = {
  intro: "---\ntitle: Introduction\n---\n",
  indexed: { type: "folder", name: "Example", index: pages.introduction, children: [pages.setup] },
  flat: { type: "folder", name: "Example", children: [pages.introduction, pages.setup] },
  grouped: {
    type: "folder",
    name: "Example",
    children: [
      { type: "folder", name: "Guide", children: [pages.introduction, pages.setup] },
      { type: "folder", name: "Interactive", children: [pages.screens] },
    ],
  },
}

/**
 * The example menu the tests of the screen map build on: a first screen and two groups of screens, one of them ending
 * in a command, with each node's size and a hand layout that places every node, label and line.
 */
export const menu = {
  graph: {
    screens: {
      main: { title: "Start", kind: "select", group: "main", file: "main" },
      alpha: { title: "Alpha", kind: "select", group: "alpha", file: "alpha" },
      "alpha/one": { title: "One", kind: "input", group: "alpha", file: "alpha-one" },
      beta: { title: "Beta", kind: "select", group: "beta", file: "beta" },
      "beta/one": { title: "One", kind: "input", group: "beta", file: "beta-one" },
    },
    commands: { "alpha/done": { lines: ["example run"], group: "alpha" } },
    edges: [
      ["main", "alpha", "Alpha"],
      ["main", "beta", "Beta"],
      ["alpha", "alpha/one", "One"],
      ["alpha/one", "alpha/done", "Save"],
      ["beta", "beta/one", "One"],
    ] as [string, string, string][],
    returns: [
      ["alpha", "main", "Back"],
      ["alpha/done", "alpha", "Again"],
      ["alpha/done", "main", "Done"],
      ["beta", "main", "Back"],
    ] as [string, string, string][],
  },
  size: {
    main: { width: 200, height: 100 },
    alpha: { width: 200, height: 100 },
    "alpha/one": { width: 200, height: 100 },
    "alpha/done": { width: 160, height: 40 },
    beta: { width: 200, height: 100 },
    "beta/one": { width: 200, height: 100 },
  },
  placed: {
    nodes: {
      main: { x: 0, y: 0 },
      alpha: { x: 400, y: 0 },
      "alpha/one": { x: 800, y: 0 },
      "alpha/done": { x: 1200, y: 0 },
      beta: { x: 400, y: 400 },
      "beta/one": { x: 800, y: 400 },
    },
    labels: {
      "main->alpha": { x: 260, y: 20 },
      "main->beta": { x: 270, y: 420 },
      "alpha->alpha/one": { x: 660, y: 20 },
      "alpha/one->alpha/done": { x: 1060, y: -10 },
      "beta->beta/one": { x: 660, y: 420 },
      "alpha->main": { x: 260, y: 74 },
      "alpha/done->alpha": { x: 900, y: -50 },
      "alpha/done->main": { x: 700, y: -70 },
      "beta->main": { x: 310, y: 300 },
    },
    routes: {
      "main->alpha": [{ x: 200, y: 50 }, { x: 400, y: 50 }],
      "main->beta": [{ x: 200, y: 60 }, { x: 260, y: 60 }, { x: 260, y: 450 }, { x: 400, y: 450 }],
      "alpha->alpha/one": [{ x: 600, y: 50 }, { x: 800, y: 50 }],
      "alpha/one->alpha/done": [{ x: 1000, y: 20 }, { x: 1200, y: 20 }],
      "beta->beta/one": [{ x: 600, y: 450 }, { x: 800, y: 450 }],
      "alpha->main": [{ x: 400, y: 70 }, { x: 200, y: 70 }],
      "alpha/done->alpha": [{ x: 1200, y: 10 }, { x: 1190, y: 10 }, { x: 1190, y: -20 }, { x: 610, y: -20 }, { x: 610, y: 20 }, { x: 600, y: 20 }],
      "alpha/done->main": [{ x: 1200, y: 30 }, { x: 1180, y: 30 }, { x: 1180, y: -40 }, { x: 210, y: -40 }, { x: 210, y: 90 }, { x: 200, y: 90 }],
      "beta->main": [{ x: 400, y: 470 }, { x: 300, y: 470 }, { x: 300, y: 80 }, { x: 200, y: 80 }],
    },
  },
}

/** The PNG header of an example picture of the given size, as much of the file as a size check reads. */
function png(width: number, height: number) {
  const file = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]).copy(file)
  file.writeUInt32BE(width, 16)
  file.writeUInt32BE(height, 20)
  return file
}

/** The head of an example page whose link preview carries every tag, after the given filler. */
function previewPage(path: string, filler = "") {
  const url = `https://example.com${path}`
  return `<!DOCTYPE html><html lang="en"><head><title>Example</title>${filler}<link rel="canonical" href="${url}"/>
<meta property="og:title" content="Example"/><meta property="og:description" content="An example page."/>
<meta property="og:url" content="${url}"/><meta property="og:site_name" content="Example Site"/>
<meta property="og:locale" content="en_US"/><meta property="og:image" content="https://example.com/card.0123abcd.png"/>
<meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/>
<meta property="og:image:type" content="image/png"/><meta property="og:image:alt" content="An example card"/>
<meta property="og:type" content="website"/><meta name="twitter:card" content="summary_large_image"/></head><body></body></html>`
}

/** An example site as it answers crawlers: each address with its status, headers and body. */
export const previewSite = {
  origin: "https://example.com",
  responses: {
    "/robots.txt": { status: 200, headers: { "content-type": "text/plain" }, body: "User-agent: *\nAllow: /\n" },
    "/sitemap.xml": {
      status: 200,
      headers: { "content-type": "application/xml" },
      body: "<urlset><url><loc>https://example.com</loc></url><url><loc>https://example.com/docs</loc></url></urlset>",
    },
    "/": { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body: previewPage("") },
    "/docs": { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body: previewPage("/docs") },
    "/card.0123abcd.png": { status: 200, headers: { "content-type": "image/png" }, body: png(1200, 630) },
  } as Record<string, { status: number; headers: Record<string, string>; body: string | Buffer }>,
  previewPage,
  png,
}

/**
 * The example canvases the tests of the smallest zoom build on, each with its content's extent, the window it shows in
 * and the room a fitted view keeps clear at each side: one in a window with no room inside the room kept clear, one
 * smaller than its window and one far taller than its window.
 */
export const canvas = {
  room: { top: "76px", bottom: "68px", left: "16px", right: "16px" } as const,
  cramped: { content: { x: 0, y: 0, width: 400, height: 300 }, window: { width: 1280, height: 100 } },
  small: { content: { x: 0, y: 0, width: 400, height: 300 }, window: { width: 1280, height: 720 } },
  tall: { content: { x: 0, y: 12, width: 1600, height: 22295 }, window: { width: 1280, height: 720 } },
}

/** The example video the tests of the Worker's ranges build on: ten bytes, a tag and the address the assets serve it at. */
export const video = {
  url: "https://example.com/_next/static/media/example.0123abcd.mp4",
  bytes: Buffer.from("0123456789"),
  etag: '"example"',
}

/**
 * An example release of a browser build of the API the site starts: its manifest, the checksum list it publishes beside
 * its files, and the digest the list names for each file.
 */
export const webRelease = {
  manifest: { apiVersion, homes: ["browser"], load: ["loader.js", "module.js", "build.wasm"] },
  digests: {
    "build.wasm": "1111111111111111111111111111111111111111111111111111111111111111",
    "loader.js": "2222222222222222222222222222222222222222222222222222222222222222",
    "manifest.json": "3333333333333333333333333333333333333333333333333333333333333333",
    "module.js": "4444444444444444444444444444444444444444444444444444444444444444",
  } as Record<string, string>,
  checksums: [
    "1111111111111111111111111111111111111111111111111111111111111111  build.wasm",
    "2222222222222222222222222222222222222222222222222222222222222222  loader.js",
    "3333333333333333333333333333333333333333333333333333333333333333  manifest.json",
    "4444444444444444444444444444444444444444444444444444444444444444  module.js",
    "",
  ].join("\n"),
}

/** An example host that serves a site up to 1000 bytes in up to 20 files, each file up to 100, and the files of an example site. */
export const hostSite = {
  host: { name: "Example host", source: "https://example.com/limits", site: 1000, file: 100, files: 20 },
  files: [
    { path: "index.html", size: 60 },
    { path: "build.wasm", size: 90 },
  ],
}

/** A visitor of each system the docs write commands for, by the platform's id and the start of its browser's user agent. */
export const visitors = [
  { platform: "linux", userAgent: "Mozilla/5.0 (X11; Linux x86_64)" },
  { platform: "macos", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
  { platform: "windows", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
]

/** An example page of steps, with commands for every platform, for one platform alone, and a step run as an administrator. */
export const stepsPage = [
  "---",
  "title: Example",
  "---",
  "",
  '<div className="fd-steps">',
  '<div className="fd-step">',
  "",
  "## Prepare",
  "",
  '<Platform only="linux">',
  "```sh",
  "example prepare --linux",
  "```",
  "</Platform>",
  "",
  '<Platform only="windows">',
  "Run this in PowerShell as an administrator.",
  "",
  "```powershell",
  "example prepare --windows",
  "example join",
  "```",
  "</Platform>",
  "",
  "</div>",
  '<div className="fd-step">',
  "",
  "## Start",
  "",
  "```sh",
  "example start",
  "```",
  "",
  "For your own copy:",
  "",
  "```sh",
  "example key <name>",
  "example start <owner>/<repository>",
  "```",
  "",
  "</div>",
  "</div>",
].join("\n")
