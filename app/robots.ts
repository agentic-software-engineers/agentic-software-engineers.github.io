import type { MetadataRoute } from "next"

import { siteUrl } from "@/lib/source"

export const dynamic = "force-static"

/** Every crawler may read every page, and finds them all in the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
