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

/** A docs page as the loader holds it: its path in the docs tree and the day its frontmatter names, if any. */
export interface DocsPage {
  path: string
  data: { lastmod?: string | Date }
}

/**
 * The day a docs page last changed. A generated page carries that day in its frontmatter, written by the product's
 * generator from the commits of its inputs. Every other page dates by its file's history: a product's page in the
 * docs/content folder of its checkout in .products, and the site's own pages in content/docs.
 */
export function docsChange({ path, data }: DocsPage) {
  // The generator knows the inputs of the page it writes, so its date leads
  if (data.lastmod) return new Date(data.lastmod)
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

/**
 * The day the o3s screen map last changed, in the screens o3s records for every dialog the map shows. o3s records them
 * again with each change to those dialogs and their answers, so they date the map's pictures and its paths alike.
 */
export const screensChange = () => lastChange(".products/o3s", "docs/screens.json")
