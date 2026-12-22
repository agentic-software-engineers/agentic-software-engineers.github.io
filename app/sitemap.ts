import { globSync } from "node:fs"
import { dirname, sep } from "node:path"
import type { MetadataRoute } from "next"

import { architecturePage } from "@/lib/architecture"
import { architectureViews } from "@/lib/architecture-views"
import { blogSource, siteUrl, source } from "@/lib/source"

export const dynamic = "force-static"

/* The app's own pages with a fixed address, read from its routes: route groups add nothing to the address,
   and a route with a parameter belongs to the content source that fills it */
function routes() {
  return globSync("app/**/page.{md,mdx,ts,tsx}")
    .map((file) => dirname(file).split(sep).slice(1).filter((part) => !/^\(.*\)$/.test(part)))
    .filter((parts) => !parts.some((part) => part.startsWith("[")))
    .map((parts) => `/${parts.join("/")}`)
}

/** Lists every page of the site so search engines can find each one. */
export default function sitemap(): MetadataRoute.Sitemap {
  const views = architectureViews.map(({ id }) => architecturePage(id))
  const pages = [...routes(), ...views, ...[...source.getPages(), ...blogSource.getPages()].map((page) => page.url)].sort()
  return pages.map((url) => ({ url: `${siteUrl}${url === "/" ? "" : url}` }))
}
