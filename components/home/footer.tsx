import { GitHubIcon } from "@/components/site-menu"
import { site } from "@/lib/site"

/** The landing page's foot: the copyright, and GitHub at the right. */
export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-(--fd-layout-width) items-center justify-between px-4 py-8 text-sm text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <a href={site.links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="transition-colors hover:text-fd-foreground">
          <GitHubIcon className="size-4" />
        </a>
      </div>
    </footer>
  )
}
