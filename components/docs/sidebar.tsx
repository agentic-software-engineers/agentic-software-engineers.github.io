"use client"

import { useTreeContext } from "fumadocs-ui/contexts/tree"
import {
  Sidebar,
  SidebarCollapseTrigger,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
  type SidebarProps,
} from "fumadocs-ui/layouts/notebook/slots/sidebar"

import { SiteMenuDrawer } from "@/components/site-menu"

/** The docs sidebar beside the page on wider screens, and on phones the site's menu every page opens. */
function DocsSidebar(props: SidebarProps) {
  const { mode } = useSidebar()
  const { full } = useTreeContext()
  return mode === "drawer" ? <SiteMenuDrawer tree={full} /> : <Sidebar {...props} />
}

/** The docs layout's sidebar slot: Fumadocs' own parts, with the sidebar above in their place. */
export const docsSidebar = { provider: SidebarProvider, root: DocsSidebar, trigger: SidebarTrigger, collapseTrigger: SidebarCollapseTrigger, useSidebar }
