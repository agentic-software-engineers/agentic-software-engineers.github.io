"use client"

import Image from "next/image"
import Link from "next/link"
import { FullSearchTrigger, SearchTrigger } from "fumadocs-ui/layouts/shared/slots/search-trigger"
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch"

import { MenuTrigger } from "@/components/site-menu"
import { site } from "@/lib/site"

/**
 * The one navbar of the landing page and the docs: the logo leading home and the site's links on the left, search in
 * the middle and the light, dark and system switch on the right, aligned with the content column. Its bar spans the
 * window. On phones the menu button at the right edge opens the same drawer on every page.
 */
function SiteHeader({ sidebar = false }: { sidebar?: boolean }) {
  // The docs sidebar carries the site's links below the large breakpoint, where Fumadocs shows them
  const linked = sidebar ? "max-lg:hidden" : "max-md:hidden"
  return (
    <header className="sticky top-(--fd-docs-row-1,0px) z-40 h-(--site-nav) [grid-area:header] layout:[--fd-header-height:var(--site-nav)] before:absolute before:inset-y-0 before:inset-x-[calc(50%-50vw)] before:-z-10 before:border-b before:bg-fd-background/80 before:backdrop-blur-lg">
      <nav className="mx-auto flex h-full w-full max-w-(--fd-layout-width) items-center gap-4 px-4">
        {/* Two equal sides keep search in the middle, as the Fumadocs notebook header lays out its top navbar */}
        <div className="flex flex-1 items-center gap-1">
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
        </div>
        <FullSearchTrigger hideIfDisabled className="w-full max-w-sm rounded-xl ps-2.5 max-md:hidden" />
        <div className="flex flex-1 items-center justify-end gap-1.5">
          <SearchTrigger hideIfDisabled className="md:hidden [&_svg]:size-(--icon-size)" />
          <ThemeSwitch mode="light-dark-system" className="max-md:hidden" />
          <MenuTrigger className="md:hidden" />
        </div>
      </nav>
    </header>
  )
}

/** The navbar as the header slot of the landing page's layout. */
export function HomeHeader() {
  return <SiteHeader />
}

/** The navbar as the header slot of the docs layout, whose sidebar carries the site's links below the large breakpoint. */
export function DocsHeader() {
  return <SiteHeader sidebar />
}
