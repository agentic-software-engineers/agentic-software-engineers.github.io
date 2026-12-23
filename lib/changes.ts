import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { join } from "node:path"

const git = (repo: string, args: string[]) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim()

const full = new Set<string>()

/**
 * The day a file last changed, from the history of the repository that holds it: the commit that last touched it,
 * or the repository's latest commit for a file the repository builds rather than tracks. The repository holds its
 * whole history, since a shallow clone would date every file to its one commit.
 */
function lastChange(repo: string, file: string) {
  // Read each repository's depth once a build
  if (!full.has(repo)) {
    // A shallow clone holds too little history to date a file
    if (git(repo, ["rev-parse", "--is-shallow-repository"]) === "true") {
      throw new Error(`${repo} is a shallow clone. Clone it with its full history so each page carries the day it last changed.`)
    }
    full.add(repo)
  }
  const tracked = git(repo, ["log", "-1", "--format=%cI", "--", file])
  // A tracked file dates itself, and a file the repository builds dates to the repository's latest commit
  if (tracked) return new Date(tracked)
  // A path that names no file in the checkout is a wrong mapping, which fails the build
  if (!existsSync(join(repo, file))) throw new Error(`${repo} holds no ${file} to date`)
  return new Date(git(repo, ["log", "-1", "--format=%cI"]))
}

/**
 * The day a docs page last changed. A product's page comes from the docs/content folder of its checkout in
 * .products, and every other page from the site's own content/docs.
 */
export function docsChange(path: string) {
  const [folder, ...rest] = path.split("/")
  const product = `.products/${folder}`
  // A page under a product's folder changes in the product's repository
  if (rest.length && existsSync(product)) return lastChange(product, `docs/content/${rest.join("/")}`)
  return lastChange(".", `content/docs/${path}`)
}

/** The day a blog post last changed in the site's content/blog. */
export const postChange = (path: string) => lastChange(".", `content/blog/${path}`)

/** The day the o3s architecture last changed, in the architecture folder of the o3s checkout every view is drawn from. */
export const architectureChange = () => lastChange(".products/o3s", "docs/architecture")
