import { HomeLayout } from "fumadocs-ui/layouts/home"

import { SiteFooter } from "@/components/site-footer"
import { HomeMenu } from "@/components/site-menu"
import { baseOptions } from "@/app/layout.shared"
import { source } from "@/lib/source"

/** The landing page: the site's navbar with its menu on phones, its sections as wide as the docs, and the footer. */
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <HomeMenu tree={source.getPageTree()}>
      <HomeLayout {...baseOptions()} className="[--fd-layout-width:1200px]">
        {children}
        <SiteFooter />
      </HomeLayout>
    </HomeMenu>
  )
}
