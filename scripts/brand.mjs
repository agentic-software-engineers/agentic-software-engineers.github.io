/**
 * Brings the ASE fonts into app/fonts: takes artwork at the commit scripts/artwork.commit names, in the checkout in
 * .artwork (CI places one there), copies each font its style/tokens.json names, and writes the faces and the font
 * variables the site's theme reads.
 */
import { execFileSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename } from "node:path"

const checkout = ".artwork"
const target = "app/fonts"
const commit = readFileSync("scripts/artwork.commit", "utf8").trim()

// Take the checkout CI placed, or bring artwork to the pinned commit
const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
if (!existsSync(checkout)) {
  execFileSync("git", ["init", "--quiet", checkout])
  git("remote", "add", "origin", "https://github.com/agentic-software-engineers/artwork.git")
}
// A fresh checkout has no commit yet, and reads as one to bring in
const head = () => {
  try {
    return git("rev-parse", "HEAD")
  } catch {
    return ""
  }
}
if (head() !== commit) {
  git("fetch", "--quiet", "--depth", "1", "origin", commit)
  git("checkout", "--quiet", "--detach", commit)
}

const { fonts } = JSON.parse(readFileSync(`${checkout}/style/tokens.json`, "utf8"))
rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })

// Give each font its file, its license and one variable face covering every weight
const faces = []
const variables = []
for (const [role, font] of Object.entries(fonts)) {
  copyFileSync(`${checkout}/${font.file}`, `${target}/${basename(font.file)}`)
  copyFileSync(`${checkout}/${font.license}`, `${target}/${basename(font.license)}`)
  faces.push(`@font-face {
  font-family: "${font.family}";
  src: url("./${basename(font.file)}") format("truetype");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}`)
  variables.push(`  --font-ase-${role}: "${font.family}";`)
}

writeFileSync(`${target}/fonts.css`, `/* Written by scripts/brand.mjs from artwork's style/tokens.json */\n\n${faces.join("\n\n")}\n\n:root {\n${variables.join("\n")}\n}\n`)
console.log(`fonts: ${Object.values(fonts).map((font) => font.family).join(", ")} copied to ${target} from artwork ${commit.slice(0, 7)}`)
