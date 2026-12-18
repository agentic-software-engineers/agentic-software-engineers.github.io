import type { MetadataRoute } from "next"

import { siteUrl } from "@/lib/source"

export const dynamic = "force-static"

/** Opens the whole site to search engines and points them at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
