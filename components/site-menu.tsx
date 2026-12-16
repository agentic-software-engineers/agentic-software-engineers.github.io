"use client"

import { Menu, X } from "lucide-react"
import { buttonVariants } from "fumadocs-ui/components/ui/button"
import {
  SidebarDrawerContent,
  SidebarDrawerOverlay,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarViewport,
  useSidebar,
} from "fumadocs-ui/components/sidebar/base"
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch"

import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** The button that opens the site's menu on phones, the same on every page. */
export function MenuTrigger({ className }: { className?: string }) {
  return (
    <SidebarTrigger aria-label="Menu" className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "[&_svg]:size-(--icon-size)", className)}>
      <Menu />
    </SidebarTrigger>
  )
}

/** The site's links in the landing page's menu, each closing it, as the sections they lead to share its page. */
function HomeMenuLinks() {
  const { setOpen } = useSidebar()
  return site.nav.map((item) => (
    <SidebarItem key={item.url} href={item.url} onClick={() => setOpen(false)}
      className="relative flex flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none">
      {item.text}
    </SidebarItem>
  ))
}

/**
 * The landing page's menu on phones: the drawer the docs open from the right, as Fumadocs draws it, carrying the site's
 * links and the theme switch.
 */
export function HomeMenu({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      {children}
      <SidebarDrawerOverlay className="fixed inset-0 z-40 backdrop-blur-xs data-[state=closed]:animate-fd-fade-out data-[state=open]:animate-fd-fade-in" />
      <SidebarDrawerContent className="fixed inset-y-0 inset-e-0 z-40 flex w-[85%] max-w-[380px] flex-col border-s bg-fd-background text-[0.9375rem] shadow-lg data-[state=closed]:animate-fd-sidebar-out data-[state=open]:animate-fd-sidebar-in">
        <div className="flex flex-col gap-3 p-4 pb-2">
          <SidebarTrigger
            className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "ms-auto text-fd-muted-foreground" })}>
            <X className="size-4" />
          </SidebarTrigger>
        </div>
        <SidebarViewport>
          <HomeMenuLinks />
        </SidebarViewport>
        {/* The light, dark and system switch at the foot, as Fumadocs ends the docs drawer */}
        <div className="flex flex-row items-center justify-end border-t p-4 pt-2 text-fd-muted-foreground">
          <ThemeSwitch mode="light-dark-system" />
        </div>
      </SidebarDrawerContent>
    </SidebarProvider>
  )
}
