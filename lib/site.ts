import type { Metadata } from "next"

export const site = {
  name: "Agentic Software Engineers",
  links: {
    github: "https://github.com/agentic-software-engineers",
    repo: "https://github.com/agentic-software-engineers/agentic-software-engineers.github.io",
  },
  /** The navbar's links, the same on every page. */
  nav: [
    { text: "Projects", url: "/#projects" },
    { text: "FAQ", url: "/#faq" },
    { text: "Blog", url: "/blog" },
    { text: "Docs", url: "/docs" },
  ],
}

/** The link preview every page shares: the site's name and its picture. */
export const preview = {
  type: "website" as const,
  siteName: site.name,
  images: [{ url: "/og-image.png", width: 1200, height: 630 }],
}

/** What the site offers, the description of every page that names none of its own. */
export const tagline = "Fail fast. Fix faster. Ship fastest. Secure. Open-source tools for engineering with AI agents, locked down by default."

/**
 * A page's metadata: its title and description, shown in its link preview too, at the page's own address. A page with
 * no description of its own takes the site's, as link previews need one.
 */
export function pageMetadata({ title, description = tagline, path }: { title: string; description?: string; path: string }): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { ...preview, url: path, title, description } }
}
