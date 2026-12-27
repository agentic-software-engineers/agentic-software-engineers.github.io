import type { Article, BlogPosting, Graph, Organization, WebSite, WithContext } from "schema-dts"

import { displayName, profileUrl } from "@/lib/authors"
import { aseImage, site, tagline, type PageInfo } from "@/lib/site"
import { siteUrl } from "@/lib/source"

/** A path of the site as the full address structured data names. */
const absolute = (path: string) => `${siteUrl}${path === "/" ? "" : path}`

/** The picture a page's link preview shows, which Google takes as the page's image as well. */
const image = (page: PageInfo) => absolute((page.image ?? aseImage).url)

/** The community behind the site, which publishes every page and writes the docs. */
const organization = {
  "@type": "Organization",
  name: site.name,
  url: siteUrl,
  logo: absolute("/icon.png"),
  description: tagline,
  sameAs: [site.links.github],
} satisfies Organization

/* The home page names the community once and points to it from the site */
const owner = `${siteUrl}/#organization`
const website: WebSite = { "@type": "WebSite", name: site.name, url: `${siteUrl}/`, publisher: { "@id": owner } }

/** The home page's data: the site under its name, and the community that makes it, as Google reads site names and logos. */
export function home(): Graph {
  return {
    "@context": "https://schema.org",
    "@graph": [{ ...organization, "@id": owner }, website],
  }
}

/** A blog post as Google reads articles: its headline, days, authors by their GitHub profiles and its picture. */
export async function blogPosting(page: PageInfo, { published, modified, authors }: { published: Date; modified: Date; authors: string[] }): Promise<WithContext<BlogPosting>> {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: page.title,
    description: page.description ?? tagline,
    url: absolute(page.path),
    mainEntityOfPage: absolute(page.path),
    image: image(page),
    datePublished: published.toISOString(),
    dateModified: modified.toISOString(),
    author: await Promise.all(authors.map(async (login) => ({ "@type": "Person" as const, name: await displayName(login), url: profileUrl(login) }))),
    publisher: organization,
  }
}

/** A docs page as Google reads articles: its headline, its picture, the day it last changed and the community that writes the docs. */
export function article(page: PageInfo, { modified }: { modified: Date }): WithContext<Article> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.title,
    description: page.description ?? tagline,
    url: absolute(page.path),
    mainEntityOfPage: absolute(page.path),
    image: image(page),
    dateModified: modified.toISOString(),
    author: organization,
    publisher: organization,
  }
}
