import type { Metadata } from "next"
import type { StaticImageData } from "next/image"

import aseCard from "@/app/previews/ase.png"

export const site = {
  name: "Agentic Software Engineers",
  links: {
    github: "https://github.com/agentic-software-engineers",
    repo: "https://github.com/agentic-software-engineers/agentic-software-engineers.github.io",
  },
  /** The navbar's links, the same on every page. */
  nav: [
    { text: "Blog", url: "/blog" },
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

/** The link preview every page shares: the site's name, its language and the ASE card. */
export const preview = {
  type: "website" as const,
  siteName: site.name,
  locale: "en_US",
  images: [previewImage(aseCard, `The ship mark of ${site.name}`)],
}

/** What the site offers, the description of every page that names none of its own. */
export const tagline = "Fail fast. Fix faster. Ship fastest. Secure. Open-source tools for engineering with AI agents, locked down by default."

/** What a page says about itself: its title, its description and its path, read by its metadata and its structured data alike. */
export interface PageInfo {
  title: string
  description?: string
  path: string
}

/**
 * The site's title, and the title of every other page, which names the page first and the site last. A page adds its
 * own parts in front, like the project a docs page belongs to.
 */
export const siteTitle = { default: site.name, template: `%s | ${site.name}` }

/**
 * A page's metadata: its title and description, shown in its link preview too, at the page's own address. The page's
 * title gains the site's name from the title template, while the preview names the site apart as its site name. A
 * page with no description of its own takes the site's, as link previews need one.
 */
export function pageMetadata({ title, description = tagline, path }: PageInfo): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { ...preview, url: path, title, description } }
}
