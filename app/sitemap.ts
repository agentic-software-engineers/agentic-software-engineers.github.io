import type { MetadataRoute } from "next"

import { siteUrl, source } from "@/lib/source"

export const dynamic = "force-static"

/** Every page of the site: the home page, the privacy notice, and each docs page from the docs source. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/privacy", ...source.getPages().map((page) => page.url)]
  return pages.map((url) => ({ url: `${siteUrl}${url === "/" ? "" : url}` }))
}
