import Link from "next/link"

import { site } from "@/lib/site"

const links = [
  { text: "GitHub", href: site.links.github, external: true },
  { text: "Privacy", href: "/privacy" },
]

/**
 * The foot every page ends with: the copyright and the site's links in one quiet row as tall as the navbar a page
 * starts with, stacked on phones.
 */
export function SiteFooter() {
  return (
    <footer className="border-t md:h-(--site-nav)">
      <div className="mx-auto flex max-w-(--fd-layout-width) flex-col items-center justify-center gap-3 px-6 py-4 text-(length:--footer-link-size) tracking-(--footer-link-tracking) text-muted-foreground opacity-(--footer-link-opacity) md:h-full md:flex-row md:justify-between md:px-4 md:py-0">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <nav aria-label="Footer" className="flex gap-8 md:gap-10">
          {links.map(({ text, href, external }) => (
            <Link key={text} href={href} {...(external && { target: "_blank", rel: "noreferrer" })}
              className="transition-colors hover:text-fd-foreground">
              {text}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
