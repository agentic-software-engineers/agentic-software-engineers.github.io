"use client"

import Image from "next/image"
import Link from "next/link"
import { Menu } from "lucide-react"
import { buttonVariants } from "fumadocs-ui/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "fumadocs-ui/components/ui/popover"
import { FullSearchTrigger, SearchTrigger } from "fumadocs-ui/layouts/shared/slots/search-trigger"
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch"

import { site } from "@/lib/site"

function GitHubIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
    </svg>
  )
}

/**
 * The one navbar of the landing page and the docs: the logo leading home and the site's links on the left, search,
 * GitHub and the light and dark switch on the right, aligned with the content column. Its bar spans the window. The
 * docs add their sidebar button at the right edge on phones, in place of the menu.
 */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  const icon = buttonVariants({ variant: "ghost", size: "icon-sm" })
  // The docs sidebar carries the site's links and GitHub below the large breakpoint, where Fumadocs shows them
  const linked = children ? "max-lg:hidden" : "max-md:hidden"
  return (
    <header className="sticky top-(--fd-docs-row-1,0px) z-40 h-(--site-nav) [grid-area:header] layout:[--fd-header-height:var(--site-nav)] before:absolute before:inset-y-0 before:inset-x-[calc(50%-50vw)] before:-z-10 before:border-b before:bg-fd-background/80 before:backdrop-blur-lg">
      <nav className="mx-auto flex h-full w-full max-w-(--fd-layout-width) items-center gap-1 px-4">
        {/* The ASE lockup, in the variant that matches the theme */}
        <Link href="/" aria-label="ASE" className="me-4 inline-flex items-center">
          <Image src="/brand/lockup/light.svg" alt="" width={115} height={22} className="dark:hidden" />
          <Image src="/brand/lockup/dark.svg" alt="" width={115} height={22} className="hidden dark:block" />
        </Link>
        {site.nav.map((item) => (
          <Link key={item.url} href={item.url} className={`px-2.5 py-1.5 text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground ${linked}`}>
            {item.text}
          </Link>
        ))}
        <div className="ms-auto flex items-center gap-1.5">
          <FullSearchTrigger hideIfDisabled className="w-56 rounded-xl ps-2.5 max-md:hidden" />
          <SearchTrigger hideIfDisabled className="md:hidden" />
          <a href={site.links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={`${icon} ${linked}`}>
            <GitHubIcon className="size-4" />
          </a>
          <ThemeSwitch className="max-md:hidden" />
          {/* Open the site's links, GitHub and the light and dark switch from a menu on phones, where the docs carry
              them in their sidebar instead */}
          {!children && (
            <Popover>
              <PopoverTrigger aria-label="Menu" className={`${icon} md:hidden`}>
                <Menu className="size-4" />
              </PopoverTrigger>
              <PopoverContent align="end" className="flex w-44 flex-col p-1">
                {site.nav.map((item) => (
                  <Link key={item.url} href={item.url} className="rounded-md px-3 py-2 text-sm hover:bg-fd-accent">
                    {item.text}
                  </Link>
                ))}
                <a href={site.links.github} target="_blank" rel="noreferrer" className="rounded-md px-3 py-2 text-sm hover:bg-fd-accent">
                  GitHub
                </a>
                <ThemeSwitch className="m-2 w-fit" />
              </PopoverContent>
            </Popover>
          )}
          {children}
        </div>
      </nav>
    </header>
  )
}
