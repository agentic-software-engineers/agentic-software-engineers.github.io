import { HomeLayout } from "fumadocs-ui/layouts/home"

import { SiteFooter } from "@/components/site-footer"
import { HomeHeader } from "@/components/site-header"
import { HomeMenu } from "@/components/site-menu"
import { baseOptions } from "@/app/layout.shared"
import { source } from "@/lib/source"

/**
 * The landing page and the pages beside it: the site's navbar with its menu on phones, the page as wide as the docs
 * and growing to fill the window, and the footer at the window's foot or below the page, whichever is lower.
 * The layout holds the page's main landmark, so each page brings its content alone.
 */
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <HomeMenu tree={source.getPageTree()}>
      <HomeLayout {...baseOptions()} slots={{ header: HomeHeader }} className="[--fd-layout-width:1200px]">
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
      </HomeLayout>
    </HomeMenu>
  )
}
