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

export function GitHubIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
    </svg>
  )
}

/** The button that opens the site's menu on phones, the same on every page. */
export function MenuTrigger({ className }: { className?: string }) {
  return (
    <SidebarTrigger aria-label="Menu" className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), className)}>
      <Menu className="size-4" />
    </SidebarTrigger>
  )
}

/**
 * The foot of the site's menu and of the docs sidebar: GitHub, and the light, dark and system switch, which the navbar
 * carries itself from the medium breakpoint up.
 */
export function MenuFooter() {
  return (
    <div className="flex items-center border-t px-4 py-2.5 text-fd-muted-foreground">
      <a href={site.links.github} target="_blank" rel="noreferrer" aria-label="GitHub"
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
        <GitHubIcon className="size-4" />
      </a>
      <ThemeSwitch mode="light-dark-system" className="ms-auto md:hidden" />
    </div>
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
 * links, with its foot below them.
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
            <X />
          </SidebarTrigger>
        </div>
        <SidebarViewport>
          <HomeMenuLinks />
        </SidebarViewport>
        <MenuFooter />
      </SidebarDrawerContent>
    </SidebarProvider>
  )
}
