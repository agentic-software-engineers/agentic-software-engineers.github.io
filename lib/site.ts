import type { Metadata } from "next"
import type { StaticImageData } from "next/image"

import aseCard from "@/app/previews/ase.png"

export const site = {
  name: "Agentic Software Engineers",
  links: {
    github: "https://github.com/agentic-software-engineers",
    repo: "https://github.com/agentic-software-engineers/agentic-software-engineers.github.io",
  },
  /** The navbar's links, the same on every page, in alphabetical order. */
  nav: [
    { text: "Blog", url: "/blog" },
    { text: "Demo", url: "/terminal/o3s" },
    { text: "Docs", url: "/docs" },
  ],
}

/**
 * A link preview picture from a card scripts/previews.mjs draws, with its size, its type and the words that stand for
 * it. The build names the card's file by its content, so a new card reaches link previews at an address no crawler
 * holds yet.
 */
export function previewImage(card: StaticImageData, alt: string) {
  return { url: card.src, width: card.width, height: card.height, type: "image/png", alt }
}

/** A link preview picture, as previewImage reads it from a card. */
export type PreviewImage = ReturnType<typeof previewImage>

/** The ASE card, the picture of every page that names no card of its own. */
export const aseImage = previewImage(aseCard, `The ship mark of ${site.name}`)

/** The link preview every page shares: the site's name and its language. */
export const preview = {
  type: "website" as const,
  siteName: site.name,
  locale: "en_US",
}

/** What the site offers, the description of every page that names none of its own. */
export const tagline = "Fail fast. Fix faster. Ship fastest. Secure. Open-source tools for engineering with AI agents, locked down by default."

/**
 * What a page says about itself: its title, its description, its path and its picture, read by its metadata and its
 * structured data alike.
 */
export interface PageInfo {
  title: string
  description?: string
  path: string
  image?: PreviewImage
}

/**
 * The site's title, and the title of every other page, which names the page first and the site last. A page adds its
 * own parts in front, like the project a docs page belongs to.
 */
export const siteTitle = { default: site.name, template: `%s | ${site.name}` }

/**
 * A page's metadata: its title and description, shown in its link preview too, at the page's own address. The page's
 * title gains the site's name from the title template, while the preview names the site apart as its site name. A
 * page with no description of its own takes the site's, as link previews need one, and a page with no picture of its
 * own shows the ASE card.
 */
export function pageMetadata({ title, description = tagline, path, image = aseImage }: PageInfo): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { ...preview, url: path, title, description, images: [image] } }
}
