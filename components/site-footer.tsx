import Link from "next/link"

import { site } from "@/lib/site"

function GitHubIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
    </svg>
  )
}

/** The foot every page ends with: the copyright and the privacy page, and GitHub at the right, the site's one link to it. */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-(--fd-layout-width) items-center justify-between px-4 py-8 text-sm text-muted-foreground">
        <div className="flex gap-4">
          <p>
            © {new Date().getFullYear()} {site.name}
          </p>
          <Link href="/privacy" className="transition-colors hover:text-fd-foreground">
            Privacy
          </Link>
        </div>
        <a href={site.links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="transition-colors hover:text-fd-foreground">
          <GitHubIcon className="size-4" />
        </a>
      </div>
    </footer>
  )
}
