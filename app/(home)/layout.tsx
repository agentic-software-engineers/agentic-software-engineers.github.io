import { HomeLayout } from "fumadocs-ui/layouts/home"

import { Footer } from "@/components/home/footer"
import { baseOptions } from "@/lib/layout.shared"

/** The landing page: the site's navbar, its sections as wide as the docs, and the footer. */
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <HomeLayout {...baseOptions()} className="[--fd-layout-width:1200px]">
      {children}
      <Footer />
    </HomeLayout>
  )
}
