import { DocsLayout } from "fumadocs-ui/layouts/notebook"

import { PlatformScript } from "@/components/docs/platform"
import { SiteFooter } from "@/components/site-footer"
import { baseOptions } from "@/app/layout.shared"
import { source } from "@/lib/source"

/**
 * The docs: the site's navbar on top, and in the sidebar below it every product with its pages, as wide as the landing
 * page, and the site's footer below. On phones the navbar's menu button opens the sidebar.
 */
export default function Layout({ children }: LayoutProps<"/docs">) {
  const base = baseOptions({ sidebar: true })
  return (
    <>
      <PlatformScript />
      <DocsLayout tree={source.getPageTree()} {...base} nav={{ ...base.nav, mode: "top" }} tabs={false}
        containerProps={{ className: "[--fd-layout-width:1200px]" }}>
        {children}
      </DocsLayout>
      <div className="[--fd-layout-width:1200px]">
        <SiteFooter />
      </div>
    </>
  )
}
