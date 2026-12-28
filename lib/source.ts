import { existsSync, readFileSync } from "node:fs"
import { dirname } from "node:path"
import type { StaticImageData } from "next/image"
import { createElement, Fragment } from "react"
import { Maximize2 } from "lucide-react"
import rehypeCitation from "rehype-citation"
import { flattenTree } from "fumadocs-core/page-tree"
import { llms, loader } from "fumadocs-core/source"
import { applyMdxPreset } from "fumadocs-mdx/config"
import { defineCollections, defineDocs } from "fumadocs-mdx/macro"
import { metaSchema, pageSchema } from "fumadocs-core/source/schema"
import { z } from "zod"

import { SimpleIcon } from "@/components/docs/simple-icon"
import { blogPageSchema } from "@/lib/blog"
import { rehypeReferenceLinks } from "@/lib/references"
import { previewImage } from "@/lib/site"

/** The site's address, for links that leave it, like the ones agents follow from llms.txt. */
export const siteUrl = "https://agentic-software-engineers.com"

/** The .md file of a docs page under /llms.mdx. */
export function markdownUrl(url: string) {
  return `/llms.mdx${url.replace(/\/$/, "")}.md`
}

/** A docs page's frontmatter, with the day its generator dates it to when a product generates the page. */
const docsPageSchema = pageSchema.extend({
  lastmod: z.iso.datetime({ offset: true }).or(z.date()).optional(),
})

/** The docs home lives here, and each product's docs are copied in by scripts/products.mjs. */
const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: docsPageSchema,
  },
  meta: {
    schema: metaSchema,
  },
})

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
  plugins: [
    {
      transformPageTree: {
        // Lead each project's folder with the project's mark, which scripts/brand.mjs brings from artwork
        folder(node, folderPath) {
          const mark = `/brand/marks/${folderPath}.svg`
          // Mark only the top-level folders of a project with a mark
          if (folderPath.includes("/") || !existsSync(`public${mark}`)) return node
          return { ...node, icon: createElement("img", { src: mark, alt: "", className: "size-4" }) }
        },
        // Lead a page with the tool's mark its frontmatter names as simple-icons:<slug>
        file(node) {
          // Mark only the pages that name a simple-icons mark
          if (typeof node.icon !== "string" || !node.icon.startsWith("simple-icons:")) return node
          return { ...node, icon: createElement(SimpleIcon, { slug: node.icon.slice("simple-icons:".length) }) }
        },
      },
    },
    {
      transformPageTree: {
        // End each link that leaves the docs for a page of the site on the mark that says it opens its own page
        file(node) {
          // Mark only the links to the site's pages outside the docs
          if (node.external || !/^\/(?!\/|docs(\/|$))/.test(node.url)) return node
          const mark = createElement(Maximize2, { role: "img", "aria-label": "Opens its own page", className: "ms-auto text-fd-muted-foreground" })
          return { ...node, name: createElement(Fragment, null, node.name, mark) }
        },
      },
    },
  ],
})

/**
 * The project a docs page belongs to: its folder, which names its mark and its card too, and its name as the sidebar
 * names the folder. The pages in the docs' own folder belong to the docs as a whole.
 */
export function project(page: { path: string }) {
  const folder = dirname(page.path).split("/")[0]
  const node = source.getPageTree().children.find((node) => node.type === "folder" && source.getNodeMeta(node)?.path.startsWith(`${folder}/`))
  // Name the folder that holds the page, and no project for a page in the docs' own folder
  return node?.type === "folder" ? { folder, name: String(node.name) } : undefined
}

/** The products with a card of their own, as scripts/previews.mjs lists them beside the cards it draws. */
const cards: string[] = JSON.parse(readFileSync("app/previews/cards.json", "utf8"))

/**
 * The link preview picture of a project's pages: the card scripts/previews.mjs draws from the project's mark. A
 * project without a mark has no card, and its pages show the site's.
 */
export async function projectImage({ folder, name }: { folder: string; name: string }) {
  // Leave the picture to the site's card for a project without a card of its own
  if (!cards.includes(folder)) return undefined
  const card: StaticImageData = (await import(`@/app/previews/${folder}.png`)).default
  return previewImage(card, `The mark of ${name}`)
}

/**
 * The pages before and after a page, within its project: a project's docs read as one book of their own, and the
 * pages outside every project follow the whole tree. The book holds the docs pages alone, so the tree's links to pages
 * elsewhere on the site stay in the sidebar.
 */
export function neighbours(url: string) {
  const tree = source.getPageTree()
  const project = tree.children.find((node) => node.type === "folder" && flattenTree([node]).some((page) => page.url === url))
  const pages = flattenTree(project ? [project] : tree.children).filter((node) => source.getNodePage(node))
  const index = pages.findIndex((page) => page.url === url)
  // A page the tree leaves out reads on its own, with no page before or after it
  if (index === -1) return {}
  return { previous: pages[index - 1], next: pages[index + 1] }
}

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${siteUrl}${page.url})

${await page.data.getText("processed")}`,
  // Link to the files under /llms.mdx with the full address, so agents can follow them
  renderUrl: (item) =>
    /^\/.*\.(md|txt)$/.test(item.url) ? `${siteUrl}/llms.mdx${item.url}` : `${siteUrl}${item.url}`,
})

/** The blog's bibliography, which the citations and the links to each source both read. */
const bibliography = { bibliography: "references.bib", path: "content/blog" }

/**
 * The blog's posts, each a page under /blog. A post cites a source from the blog's bibliography as [@key], which shows
 * as a plain number in IEEE style, and the references list the sources where the post writes [^ref], each linking its
 * title and address to the source. The Fumadocs preset keeps the plugins every page gets.
 */
const blog = defineCollections({
  type: "doc",
  dir: "content/blog",
  schema: blogPageSchema,
  mdxOptions: applyMdxPreset({
    rehypePlugins: [
      [rehypeCitation, { ...bibliography, csl: "ieee.csl", linkCitations: false }],
      [rehypeReferenceLinks, bibliography],
    ],
  }),
})

export const blogSource = loader({ baseUrl: "/blog", source: blog.toFumadocsSource() })
