import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

import { SiteHeader } from "@/components/site-header"

/** What the landing page and the docs share: one navbar, to which the docs add their sidebar button. */
export function baseOptions(tools?: React.ReactNode): BaseLayoutProps {
  return {
    nav: { component: <SiteHeader>{tools}</SiteHeader> },
  }
}
