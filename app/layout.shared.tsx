import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

import { SiteHeader } from "@/components/site-header"
import { site } from "@/lib/site"

/**
 * What the landing page and the docs share: one navbar, to which the docs add their sidebar button. On phones the
 * docs sidebar carries the site's links above the pages, with GitHub beside the theme switch at its foot. The docs
 * home is the sidebar's Overview, so the link to the docs stays in the navbar.
 */
export function baseOptions(tools?: React.ReactNode): BaseLayoutProps {
  return {
    nav: { component: <SiteHeader>{tools}</SiteHeader> },
    githubUrl: site.links.github,
    links: [
      ...site.nav.filter((item) => item.url !== "/docs").map((item) => ({ ...item, on: "menu" as const })),
      { type: "custom", on: "menu", children: <hr className="mx-2 -mt-1.5" /> },
    ],
  }
}
