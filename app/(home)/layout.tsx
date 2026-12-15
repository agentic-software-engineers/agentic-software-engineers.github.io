import { HomeLayout } from "fumadocs-ui/layouts/home"

import { Footer } from "@/components/home/footer"
import { HomeMenu } from "@/components/site-menu"
import { baseOptions } from "@/app/layout.shared"

/** The landing page: the site's navbar with its menu on phones, its sections as wide as the docs, and the footer. */
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <HomeMenu>
      <HomeLayout {...baseOptions()} className="[--fd-layout-width:1200px]">
        {children}
        <Footer />
      </HomeLayout>
    </HomeMenu>
  )
}
