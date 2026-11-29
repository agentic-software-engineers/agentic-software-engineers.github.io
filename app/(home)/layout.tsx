import { HomeLayout } from "fumadocs-ui/layouts/home"

import { Footer } from "@/components/home/footer"
import { baseOptions } from "@/lib/layout.shared"
import { site } from "@/lib/site"

// the landing page: the shared navbar with its own links, always dark, as wide as its sections
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <div className="dark flex flex-1 flex-col bg-background text-foreground [color-scheme:dark] [--fd-layout-width:1200px]">
      <HomeLayout {...baseOptions()} links={site.nav} themeSwitch={{ enabled: false }} className="[--fd-layout-width:1200px]">
        {children}
      </HomeLayout>
      <Footer />
    </div>
  )
}
