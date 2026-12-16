import Link from "next/link"

import { site } from "@/lib/site"

const links = [
  { text: "Privacy", href: "/privacy" },
  { text: "GitHub", href: site.links.github, external: true },
]

/**
 * The foot every page ends with: the copyright and the site's links in one quiet row, stacked on phones. With `lettering`
 * the whole ASE lettering from artwork's lockup follows in the tide, standing on the bottom edge of the page.
 */
export function SiteFooter({ lettering = false }: { lettering?: boolean }) {
  return (
    <footer className="border-t">
      <div className={`mx-auto max-w-(--fd-layout-width) px-6 md:px-4 ${lettering ? "pt-10" : "py-10"}`}>
        <div className="flex flex-col items-center gap-5 text-(length:--footer-link-size) tracking-(--footer-link-tracking) text-muted-foreground opacity-(--footer-link-opacity) md:flex-row md:justify-between">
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
        {lettering && <div aria-hidden="true" className="ase-lettering mt-14 w-full bg-(image:--ase-tide) opacity-(--footer-lettering-opacity) md:mt-22" />}
      </div>
    </footer>
  )
}
