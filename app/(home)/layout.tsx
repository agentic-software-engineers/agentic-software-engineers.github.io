import { HomeLayout } from "fumadocs-ui/layouts/home"

import { Footer } from "@/components/home/footer"
import { baseOptions } from "@/lib/layout.shared"

// the landing page: the shared navbar, always dark, as wide as its sections
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <div className="dark flex flex-1 flex-col bg-background text-foreground [color-scheme:dark]">
      <HomeLayout {...baseOptions()} themeSwitch={{ enabled: false }} className="[--fd-layout-width:1200px]">
        {children}
        <Footer />
      </HomeLayout>
    </div>
  )
}
