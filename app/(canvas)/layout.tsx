import { HomeLayout } from "fumadocs-ui/layouts/home"

import { HomeHeader } from "@/components/site-header"
import { HomeMenu } from "@/components/site-menu"
import { baseOptions } from "@/app/layout.shared"
import { source } from "@/lib/source"

/**
 * A page that is one canvas: the site's navbar, and the canvas filling the window below it, with no footer to scroll to.
 * The layout holds the page's main landmark, so each page brings its canvas alone.
 */
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <HomeMenu tree={source.getPageTree()}>
      <HomeLayout {...baseOptions()} slots={{ header: HomeHeader }} className="[--fd-layout-width:1200px]">
        <div data-canvas className="h-[calc(100dvh-var(--site-nav))]">
          {children}
        </div>
      </HomeLayout>
    </HomeMenu>
  )
}
