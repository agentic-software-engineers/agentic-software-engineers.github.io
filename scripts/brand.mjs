/**
 * Brings the ASE brand into the site: takes artwork at the commit scripts/artwork.commit names, in the checkout in
 * .artwork (CI places one there). It copies each font its brand/style/tokens.json names into app/fonts, with the faces
 * and the font variables the site's theme reads, the brand colours and the ASE mark into app/brand, the ASE lockup in
 * its light and dark variants into public/brand, and the mark of each project in projects/ into public/brand/marks.
 * Each font comes with the fallback fonts the tokens name for the characters it lacks, such as the braille of a mark.
 */
import { execFileSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename, dirname } from "node:path"

const checkout = ".artwork"
const target = "app/fonts"
const commit = readFileSync("scripts/artwork.commit", "utf8").trim()

// Take the checkout CI placed, or bring artwork to the pinned commit
const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
// Start an empty checkout with artwork as its origin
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
// Move the checkout to the pinned commit when it stands elsewhere
if (head() !== commit) {
  git("fetch", "--quiet", "--depth", "1", "origin", commit)
  git("checkout", "--quiet", "--detach", commit)
}

const { fonts, fallbacks = {} } = JSON.parse(readFileSync(`${checkout}/brand/style/tokens.json`, "utf8"))
rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })

// Give each font its file, its license and one variable face covering every weight
const faces = []
const variables = []
// Copy each font with its license and write its face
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
  const families = [...new Set([font.family, ...(fallbacks[role] ?? []).map((fallback) => fallback.family)])]
  variables.push(`  --font-ase-${role}: ${families.map((family) => `"${family}"`).join(", ")};`)
}

// Give each fallback font, which draws the characters a font lacks, its file and license in a folder of its own, and a
// face for its weight limited to the characters it draws
for (const fallback of Object.values(fallbacks).flat()) {
  const folder = basename(dirname(fallback.file))
  mkdirSync(`${target}/${folder}`, { recursive: true })
  copyFileSync(`${checkout}/${fallback.file}`, `${target}/${folder}/${basename(fallback.file)}`)
  copyFileSync(`${checkout}/${fallback.license}`, `${target}/${folder}/${basename(fallback.license)}`)
  faces.push(`@font-face {
  font-family: "${fallback.family}";
  src: url("./${folder}/${basename(fallback.file)}") format("truetype");
  font-weight: ${fallback.weight};
  font-style: normal;
  font-display: swap;
  unicode-range: ${fallback.unicodeRange};
}`)
}

writeFileSync(`${target}/fonts.css`, `/* Written by scripts/brand.mjs from artwork's brand/style/tokens.json */\n\n${faces.join("\n\n")}\n\n:root {\n${variables.join("\n")}\n}\n`)
console.log(`fonts: ${Object.values(fonts).map((font) => font.family).join(", ")} copied to ${target} from artwork ${commit.slice(0, 7)}`)

// Bring the brand colours and the tide gradient as artwork defines them
const colors = "app/brand"
rmSync(colors, { recursive: true, force: true })
mkdirSync(colors, { recursive: true })
copyFileSync(`${checkout}/brand/colors/tokens.css`, `${colors}/colors.css`)
console.log(`colors: tokens.css copied to ${colors}/colors.css from artwork ${commit.slice(0, 7)}`)

// Bring the ASE mark, the ship without its lettering, for the link preview
copyFileSync(`${checkout}/brand/ase/logo/mark/color.svg`, `${colors}/mark.svg`)
console.log(`mark: color copied to ${colors}/mark.svg from artwork ${commit.slice(0, 7)}`)

// Bring the ASE lockup, the mark with its lettering, for the light and the dark theme
const lockup = "public/brand/lockup"
rmSync(lockup, { recursive: true, force: true })
mkdirSync(lockup, { recursive: true })
// Copy the lockup of each theme
for (const theme of ["dark", "light"]) copyFileSync(`${checkout}/brand/ase/logo/lockup/${theme}.svg`, `${lockup}/${theme}.svg`)
console.log(`lockup: dark and light copied to ${lockup} from artwork ${commit.slice(0, 7)}`)

// Bring each project's mark, named after the project, for the docs sidebar
const marks = "public/brand/marks"
rmSync(marks, { recursive: true, force: true })
mkdirSync(marks, { recursive: true })
const projects = readdirSync(`${checkout}/projects`).filter((name) => existsSync(`${checkout}/projects/${name}/logo/mark/color.svg`))
// Copy the mark of each project
for (const project of projects) copyFileSync(`${checkout}/projects/${project}/logo/mark/color.svg`, `${marks}/${project}.svg`)
console.log(`marks: ${projects.join(", ")} copied to ${marks} from artwork ${commit.slice(0, 7)}`)
