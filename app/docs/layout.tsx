import { DocsLayout } from "fumadocs-ui/layouts/notebook"

import { PlatformScript } from "@/components/docs/platform"
import { docsSidebar } from "@/components/docs/sidebar"
import { SiteFooter } from "@/components/site-footer"
import { DocsHeader } from "@/components/site-header"
import { baseOptions } from "@/app/layout.shared"
import { source } from "@/lib/source"

/**
 * The docs: the site's navbar on top, and in the sidebar below it every product with its pages, as wide as the landing
 * page, and the site's footer below. On phones the navbar's menu button opens the site's menu, as on every page.
 */
export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <>
      <PlatformScript />
      <DocsLayout tree={source.getPageTree()} {...baseOptions()} nav={{ mode: "top" }} tabs={false} slots={{ header: DocsHeader, sidebar: docsSidebar }}
        containerProps={{ className: "[--fd-layout-width:1200px]" }}>
        {children}
      </DocsLayout>
      <div className="[--fd-layout-width:1200px]">
        <SiteFooter />
      </div>
    </>
  )
}
