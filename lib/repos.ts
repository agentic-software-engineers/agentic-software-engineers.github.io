import { site } from "@/lib/site"

/** The products whose docs the site carries, each named as its repository and its docs folder. */
const products = ["devcontainer-features", "o3s", "print-station", "taperec"]

const org = "agentic-software-engineers"

export type Repo = { name: string; url: string; stars: number; forks: number }

async function github<T>(path: string): Promise<T> {
  const token = process.env.GITHUB_TOKEN
  const res = await fetch(`https://api.github.com/repos/${org}/${path}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  // Fail the build on any error, so the facts shown are always the current ones
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${org}/${path}`)
  return (await res.json()) as T
}

/** Each product's repository facts, by the address its docs start at, fetched once at build time. */
export async function productRepos(): Promise<Record<string, Repo>> {
  const entries = await Promise.all(
    products.map(async (repo) => {
      const info = await github<{ stargazers_count: number; forks_count: number }>(repo)
      const facts: Repo = { name: `${org}/${repo}`, url: `${site.links.github}/${repo}`, stars: info.stargazers_count, forks: info.forks_count }
      return [`/docs/${repo}`, facts] as const
    }),
  )
  return Object.fromEntries(entries)
}
