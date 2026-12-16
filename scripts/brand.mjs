/**
 * Brings the ASE brand into the site: takes artwork at the commit scripts/artwork.commit names, in the checkout in
 * .artwork (CI places one there). It copies each font its style/tokens.json names into app/fonts, with the faces and
 * the font variables the site's theme reads, the brand colours into app/brand, the ASE lockup in its light and dark
 * variants into public/brand, the lockup's lettering on its own with the mask that shows it, and each project's mark into
 * public/brand/marks.
 */
import { execFileSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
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

// Bring the brand colours and the tide gradient as artwork defines them
const colors = "app/brand"
rmSync(colors, { recursive: true, force: true })
mkdirSync(colors, { recursive: true })
copyFileSync(`${checkout}/colors/tokens.css`, `${colors}/colors.css`)
console.log(`colors: tokens.css copied to ${colors}/colors.css from artwork ${commit.slice(0, 7)}`)

// Bring the ASE lockup, the mark with its lettering, for the light and the dark theme
const lockup = "public/brand/lockup"
rmSync(lockup, { recursive: true, force: true })
mkdirSync(lockup, { recursive: true })
for (const theme of ["dark", "light"]) copyFileSync(`${checkout}/ase/logo/lockup/${theme}.svg`, `${lockup}/${theme}.svg`)
console.log(`lockup: dark and light copied to ${lockup} from artwork ${commit.slice(0, 7)}`)

// Take the lettering from the lockup on its own, framed by its own paths, as a mask any fill shows through
const [lettering] = readFileSync(`${lockup}/dark.svg`, "utf8").match(/<g id="lettering">[\s\S]*?<\/g>/) ?? []
if (!lettering) throw new Error(`the lockup in artwork ${commit.slice(0, 7)} has no group with the id "lettering"`)
// The frame reads absolute points, which paths drawn with M, L, C and Z give, and stops on any other command
const paths = [...lettering.matchAll(/ d="([^"]+)"/g)].map(([, d]) => d)
for (const d of paths) {
  const other = d.match(/[^MLCZ\d\s.,-]/)
  if (other) throw new Error(`the lettering in artwork ${commit.slice(0, 7)} uses the path command "${other[0]}", the frame reads M, L, C and Z`)
}
const points = paths.flatMap((d) => d.match(/-?\d+(\.\d+)?/g).map(Number))
const xs = points.filter((_, i) => i % 2 === 0)
const ys = points.filter((_, i) => i % 2 === 1)
const [x, y] = [Math.min(...xs), Math.min(...ys)]
const [width, height] = [Math.max(...xs) - x, Math.max(...ys) - y].map((n) => +n.toFixed(3))
writeFileSync("public/brand/lettering.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}">${lettering}</svg>\n`)
writeFileSync(`${colors}/lettering.css`, `/* Written by scripts/brand.mjs from artwork's lockup: the ASE lettering as a mask any fill shows through */

.ase-lettering {
  aspect-ratio: ${width} / ${height};
  mask: url("/brand/lettering.svg") center / 100% 100% no-repeat;
}
`)
console.log(`lettering: ${width} × ${height} taken from the lockup into public/brand/lettering.svg`)

// Bring each project's mark, named after the project, for the docs sidebar
const marks = "public/brand/marks"
rmSync(marks, { recursive: true, force: true })
mkdirSync(marks, { recursive: true })
const projects = readdirSync(checkout).filter((name) => existsSync(`${checkout}/${name}/logo/mark/color.svg`))
for (const project of projects) copyFileSync(`${checkout}/${project}/logo/mark/color.svg`, `${marks}/${project}.svg`)
console.log(`marks: ${projects.join(", ")} copied to ${marks} from artwork ${commit.slice(0, 7)}`)
