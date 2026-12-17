"use client"

import { usePathname } from "fumadocs-core/framework"
import { GitFork, Star, Tag } from "lucide-react"
import { createContext, use } from "react"

import type { Repo } from "@/lib/repos"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** Each product's repository facts, by the address its docs start at. */
const Repos = createContext<Record<string, Repo>>({})

export function ReposProvider({ repos, children }: { repos: Record<string, Repo>; children: React.ReactNode }) {
  return <Repos value={repos}>{children}</Repos>
}

/* Counts read in thousands from a thousand on, with one decimal */
const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n))

/**
 * Where the site's code lives: the GitHub mark and the repository's name, with its latest release, stars and forks
 * below on a product's docs, and the organisation's name everywhere else.
 */
export function SiteSource({ className }: { className?: string }) {
  const repos = use(Repos)
  const pathname = usePathname()
  const start = Object.keys(repos).find((url) => pathname === url || pathname.startsWith(`${url}/`))
  const repo = start ? repos[start] : undefined
  const facts = repo && [
    ...(repo.version ? [{ icon: Tag, text: repo.version, label: "Latest release" }] : []),
    { icon: Star, text: short(repo.stars), label: "Stars" },
    { icon: GitFork, text: short(repo.forks), label: "Forks" },
  ]
  return (
    <a href={repo?.url ?? site.links.github} target="_blank" rel="noreferrer" title="Go to repository"
      className={cn("flex w-(--source-width) min-w-0 items-center gap-2.5 text-fd-muted-foreground transition-opacity hover:opacity-70", className)}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-(--source-mark) shrink-0">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
      <span className="flex min-w-0 flex-col gap-0.5 leading-tight">
        <span className="truncate text-(length:--source-name)">{repo?.name ?? "agentic-software-engineers"}</span>
        {facts && (
          <span className="flex gap-2 text-(length:--source-fact) opacity-75">
            {facts.map(({ icon: Icon, text, label }) => (
              <span key={label} title={label} className="flex min-w-0 items-center gap-0.5 first:truncate">
                <Icon aria-hidden="true" className="size-(--source-fact) shrink-0" />
                <span className="truncate">{text}</span>
              </span>
            ))}
          </span>
        )}
      </span>
    </a>
  )
}
