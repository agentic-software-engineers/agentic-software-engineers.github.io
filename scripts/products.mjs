/**
 * Brings each product's docs into content/docs/<repo>: takes the checkout in .products/<repo>
 * (CI places one there), or clones the product's main branch with the history that dates each page, and moves
 * a product the site reads at a fixed commit to the commit scripts/<repo>.commit pins. It runs each generator,
 * copies its docs/content, then sets its description from GitHub.
 */
import { execFileSync } from "node:child_process"
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { introFile } from "../lib/intro.mjs"

const org = "agentic-software-engineers"
const products = ["devcontainer-features", "o3s", "print-station", "taperec"]

/** Descriptions come from each repository on GitHub. */
async function description(repo) {
  const token = process.env.GITHUB_TOKEN
  const res = await fetch(`https://api.github.com/repos/${org}/${repo}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  // Fail the build when GitHub answers with an error
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${org}/${repo}`)
  const data = await res.json()
  return data.description ?? ""
}

/** Moves a checkout to the given commit, fetching it when the checkout lacks it. */
function pin(checkout, commit) {
  const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
  // Leave a checkout that already stands at the commit as it is
  if (git("rev-parse", "HEAD") === commit) return
  git("fetch", "--quiet", "--filter=blob:none", "origin", commit)
  git("checkout", "--quiet", "--detach", commit)
}

// Bring in the docs of each product
for (const repo of products) {
  const checkout = `.products/${repo}`
  const target = `content/docs/${repo}`

  // Take the checkout CI placed, or clone the product's main branch with its history
  if (!existsSync(checkout)) {
    execFileSync("git", ["clone", "--filter=blob:none", `https://github.com/${org}/${repo}.git`, checkout], { stdio: "inherit" })
  }
  // Move a pinned product's checkout to the commit its pin names when it stands elsewhere
  if (existsSync(`scripts/${repo}.commit`)) pin(checkout, readFileSync(`scripts/${repo}.commit`, "utf8").trim())

  rmSync(target, { recursive: true, force: true })
  // Give a section to each product with docs, and add the others once they have some
  if (!existsSync(`${checkout}/docs/content`)) {
    console.log(`${repo}: skipped until it has docs/content`)
    continue
  }

  // Let a product generate pages from its own sources before they are copied
  if (existsSync(`${checkout}/docs/generate.ts`)) {
    execFileSync(process.execPath, ["docs/generate.ts"], { cwd: checkout, stdio: "inherit" })
  }

  cpSync(`${checkout}/docs/content`, target, { recursive: true })
  console.log(`${repo}: docs copied to ${target}`)

  // Show the repository description in the switcher and on the overview page
  const text = await description(repo)
  const meta = JSON.parse(readFileSync(`${target}/meta.json`, "utf8"))
  writeFileSync(`${target}/meta.json`, JSON.stringify({ ...meta, description: text }, null, 2))
  const file = introFile(target)
  // Fail the build when a product's docs hold no page that introduces it
  if (!file) throw new Error(`${repo}: no index.mdx in ${target}`)
  const index = readFileSync(file, "utf8").replace(/^description:.*\n/m, "")
  writeFileSync(file, index.replace(/^---\n/, `---\ndescription: ${JSON.stringify(text)}\n`))
}
