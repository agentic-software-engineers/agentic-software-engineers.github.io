import { readFileSync } from "node:fs"
import { join } from "node:path"
import type { Element, Root, RootContent, Text } from "hast"
import { Cite } from "rehype-citation"
import { z } from "zod"

/** A bibliography entry as CSL-JSON, which names its source by a DOI or a URL so its reference always links to it. */
const referenceSchema = z
  .object({
    DOI: z.string().optional(),
    id: z.string(),
    title: z.string(),
    URL: z.url({ protocol: /^https$/ }).optional(),
  })
  .refine((reference) => reference.DOI || reference.URL, { message: "names neither a DOI nor a URL" })

/** Where a reference's link leads, and the text its entry shows for it. */
type Source = { href: string; shown: string; title: string }

/** Each entry of a bibliography by its key, with the source it links to, and an error for an entry that names no source. */
function sources(file: string) {
  const entries = new Cite(readFileSync(file, "utf8"), { generateGraph: false }).data
  const byKey = new Map<string, Source>()
  // Check each entry and keep the source it names
  for (const entry of entries) {
    const result = referenceSchema.safeParse(entry)
    // An entry without a source stops the build with its key
    if (!result.success) throw new Error(`${file}: ${entry.id} ${z.prettifyError(result.error)}`)
    const { DOI: doi, id, title, URL: url } = result.data
    const href = doi ? `https://doi.org/${doi}` : url!
    byKey.set(id.toLowerCase(), { href, shown: doi ?? href, title })
  }
  return byKey
}

/** Wraps the first occurrence of a text in an element's descendants in a link to a source, and tells whether it found the text. */
function link(parent: Element, text: string, href: string): boolean {
  // Search the children in order, the text nodes for the text and the elements in depth
  for (const [index, child] of parent.children.entries()) {
    // Find the text in depth inside an element
    if (child.type === "element" && link(child, text, href)) return true
    const at = child.type === "text" ? child.value.indexOf(text) : -1
    // Split the text node that holds the text around a link
    if (child.type === "text" && at !== -1) {
      const anchor: Element = { type: "element", tagName: "a", properties: { href }, children: [{ type: "text", value: text }] }
      const before: Text = { type: "text", value: child.value.slice(0, at) }
      const after: Text = { type: "text", value: child.value.slice(at + text.length) }
      parent.children.splice(index, 1, before, anchor, after)
      return true
    }
  }
  return false
}

/** The bibliography entries in a tree, each an element of class csl-entry. */
function entries(node: Root | Element): Element[] {
  const children: RootContent[] = node.children
  const elements = children.filter((child) => child.type === "element")
  // Keep an entry whole and look for entries inside any other element
  return elements.flatMap((element) =>
    (element.properties.className as string[] | undefined)?.includes("csl-entry") ? [element] : entries(element),
  )
}

/**
 * A rehype plugin that runs after rehype-citation and links each reference's title and the address its entry shows to
 * the source. Reading the bibliography checks it too, so the build fails on an entry that names no DOI and no URL.
 */
export function rehypeReferenceLinks(options: { bibliography: string; path: string }) {
  const file = join(options.path, options.bibliography)
  const byKey = sources(file)
  return (tree: Root) => {
    // Link each entry's address and title to the source its key names
    for (const entry of entries(tree)) {
      const key = String(entry.properties.id).replace(/^bib-/, "")
      const source = byKey.get(key)!
      // An entry whose style shows its title and address links both
      if (!link(entry, source.shown, source.href) || !link(entry, source.title, source.href)) {
        throw new Error(`${file}: the reference ${key} shows no title or no address to link`)
      }
    }
  }
}
