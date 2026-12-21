import { site } from "@/lib/site"

/**
 * The products whose docs the site carries, each named as its repository and its docs folder. A product releasing as
 * one whole shows its latest release, and one releasing each part on its own shows none.
 */
const products = [
  { repo: "devcontainer-features", release: false },
  { repo: "o3s", release: true },
  { repo: "taperec", release: true },
]

const org = "agentic-software-engineers"

export type Repo = { name: string; url: string; version?: string; stars: number; forks: number }

async function github<T>(path: string): Promise<T | undefined> {
  const token = process.env.GITHUB_TOKEN
  const res = await fetch(`https://api.github.com/repos/${org}/${path}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  // A repository without releases answers 404 for its latest release, which leaves the version out
  if (res.status === 404) return undefined
  // Fail the build on any other error, so the facts shown are always the current ones
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${org}/${path}`)
  return (await res.json()) as T
}

/** Each product's repository facts, by the address its docs start at, fetched once at build time. */
export async function productRepos(): Promise<Record<string, Repo>> {
  const entries = await Promise.all(
    products.map(async ({ repo, release: whole }) => {
      const [info, release] = await Promise.all([
        github<{ stargazers_count: number; forks_count: number }>(repo),
        whole ? github<{ tag_name: string }>(`${repo}/releases/latest`) : undefined,
      ])
      // Require every listed repository on GitHub
      if (!info) throw new Error(`GitHub has no repository ${org}/${repo}`)
      const facts: Repo = { name: `${org}/${repo}`, url: `${site.links.github}/${repo}`, version: release?.tag_name, stars: info.stargazers_count, forks: info.forks_count }
      return [`/docs/${repo}`, facts] as const
    }),
  )
  return Object.fromEntries(entries)
}
