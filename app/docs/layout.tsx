import { DocsLayout } from "fumadocs-ui/layouts/notebook"
import { SidebarTrigger } from "fumadocs-ui/layouts/notebook/slots/sidebar"
import { PanelLeft } from "lucide-react"

import { PlatformScript, PlatformSelect } from "@/components/docs/platform"
import { baseOptions } from "@/lib/layout.shared"
import { source } from "@/lib/source"

/**
 * The docs: the site's navbar on top, and in the sidebar below it the platform the commands are written for and every
 * product with its pages, as wide as the landing page. On phones the navbar opens the sidebar.
 */
export default function Layout({ children }: LayoutProps<"/docs">) {
  const base = baseOptions(
    <SidebarTrigger aria-label="Open the sidebar" className="inline-flex size-8 items-center justify-center rounded-md text-fd-muted-foreground hover:bg-fd-accent md:hidden">
      <PanelLeft className="size-4" />
    </SidebarTrigger>,
  )
  return (
    <>
      <PlatformScript />
      <DocsLayout tree={source.getPageTree()} {...base} nav={{ ...base.nav, mode: "top" }} tabs={false}
        sidebar={{ banner: <PlatformSelect /> }} containerProps={{ className: "[--fd-layout-width:1200px]" }}>
        {children}
      </DocsLayout>
    </>
  )
}
