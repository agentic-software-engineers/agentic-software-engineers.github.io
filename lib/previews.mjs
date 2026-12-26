/**
 * The rules of a link preview as a crawler reads it from a page's HTML, with no script run: the tags every preview
 * carries, the limits of its head and pictures, and how its head and a PNG's size are read. The build's checks in
 * e2e/site.spec.ts and the live check of scripts/crawlers-check.mjs share them.
 */

/** The tags every link preview reads, from Open Graph (https://ogp.me/) and X's cards, which fall back to Open Graph for the rest. */
export const previewTags = ["og:description", "og:image", "og:locale", "og:site_name", "og:title", "og:type", "og:url", "twitter:card"]

/** The properties each picture of a preview carries, after its og:image (https://ogp.me/#structured). */
export const pictureTags = ["alt", "height", "type", "width"]

/**
 * The largest page head and preview picture a messenger still reads, in bytes: Messages and WhatsApp read the head
 * within the first 300 KB (https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages,
 * https://opengraphplus.com/consumers/whatsapp/images), and 300 KB is the common safe value for WhatsApp's pictures
 * (https://opengraphplus.com/consumers/whatsapp/images).
 */
export const headLimit = 300 * 1024
export const pictureLimit = 300 * 1024

/** The text of an attribute as the HTML writes it, with its character references read back. */
export const decode = (text) =>
  text.replace(/&(amp|quot|lt|gt|#x27|#39);/g, (_, name) => ({ amp: "&", quot: '"', lt: "<", gt: ">", "#x27": "'", "#39": "'" })[name])

/**
 * The link preview in the head of a page's HTML, or in as much of it as the HTML holds: its tags by name, its title,
 * its pictures in order, each with the properties that follow it, its links by relation, and the head's length in bytes.
 * @param {string} html
 */
export function readPreview(html) {
  const end = html.indexOf("</head>")
  const head = end < 0 ? html : html.slice(0, end)
  /** @type {Map<string, string>} */
  const tags = new Map()
  /** @type {Record<string, string>[]} */
  const pictures = []
  // Read each meta tag in order, a picture's properties belonging to the picture before them
  for (const [, key, value] of head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)) {
    // Start a picture at its address and add each property to the latest one
    if (key === "og:image") pictures.push({ url: decode(value) })
    else if (key.startsWith("og:image:") && pictures.length) pictures.at(-1)[key.slice("og:image:".length)] = decode(value)
    tags.set(key, tags.get(key) ?? decode(value))
  }
  const links = new Map([...head.matchAll(/<link rel="([^"]+)" href="([^"]+)"([^>]*)>/g)].map(([, rel, href, rest]) => [rel, { href: decode(href), rest }]))
  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? "")
  return { tags, title, pictures, links, size: Buffer.byteLength(head) }
}

/**
 * The tags a preview lacks or leaves empty, each picture property named with the picture it belongs to.
 * @param {ReturnType<typeof readPreview>} preview
 */
export function missingTags({ tags, pictures }) {
  const missing = previewTags.filter((tag) => !tags.get(tag))
  return [...missing, ...pictures.flatMap((picture) => pictureTags.filter((tag) => !picture[tag]).map((tag) => `og:image:${tag} of ${picture.url}`))]
}

/**
 * A PNG's width and height as its header names them, or nothing for a file that is no PNG.
 * @param {Uint8Array} file
 */
export function pngSize(file) {
  const bytes = Buffer.from(file.buffer, file.byteOffset, file.byteLength)
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  // A PNG opens with its signature, followed by the header that names its size
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(signature)) return undefined
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}
