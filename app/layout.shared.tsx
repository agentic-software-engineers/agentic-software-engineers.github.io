import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

import { site } from "@/lib/site"

/**
 * What the landing page and the docs share: the theme switch and the site's links. Each layout leads with the site's
 * navbar in its header slot. Below the large breakpoint the docs sidebar carries the site's links above the pages. The
 * docs home is the sidebar's Overview, so the link to the docs stays in the navbar.
 */
export function baseOptions(): BaseLayoutProps {
  return {
    themeSwitch: { mode: "light-dark-system" },
    links: [
      ...site.nav.filter((item) => item.url !== "/docs").map((item) => ({ ...item, on: "menu" as const })),
      { type: "custom", on: "menu", children: <hr className="mx-2 -mt-1.5" /> },
    ],
  }
}
