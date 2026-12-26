/** The example product the tests of the docs' map folders build on, with names that stand for any product. */
export const product = {
  meta: { title: "Example", pages: ["index", "setup", "comparison"] },
  folders: [
    { folder: "cli", title: "CLI", links: [{ name: "Screens", url: "/screens/example" }] },
    { folder: "architecture", title: "Architecture", links: [{ name: "Context", url: "/architecture/example/context" }], last: true },
  ],
  cli: { title: "Command line", pages: ["commands"] },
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
