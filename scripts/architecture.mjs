/**
 * Lays out the LikeC4 projects o3s commits in docs/architecture/likec4, one for each mode, into the models the
 * architecture page draws in .architecture/<mode>.json. The views go to .architecture/views.json in the order C4 reads
 * them, from the system's context down to where it is deployed.
 */
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"

const source = ".products/o3s/docs/architecture"
const target = ".architecture"

/** One command of a package the site installs, with its output in the build log. */
const run = (command, ...args) => execFileSync(`node_modules/.bin/${command}`, args, { stdio: "inherit" })

rmSync(target, { recursive: true, force: true })
// Lay out the model once for each theme, as each project carries one theme's colors
for (const mode of ["dark", "light"]) {
  // Name the folder o3s commits for this theme when the checkout carries none
  if (!existsSync(`${source}/likec4/${mode}/likec4.config.json`)) {
    throw new Error(`architecture: ${source}/likec4/${mode} holds no LikeC4 project, which o3s commits with its architecture`)
  }
  run("likec4", "export", "json", "--no-use-dot", "-o", `${target}/${mode}.json`, `${source}/likec4/${mode}`)
  const model = JSON.parse(readFileSync(`${target}/${mode}.json`, "utf8"))
  // The page shows the views o3s draws, without the overview LikeC4 adds on its own
  delete model.views.index
  // The site serves the label fonts itself, so the model keeps its label styles and leaves the font files to the site
  const css = model.project.styles.customCss
  css.content = css.content.replace(/@font-face\s*\{[^}]*\}\s*/g, "")
  writeFileSync(`${target}/${mode}.json`, JSON.stringify(model))
}

/* The C4 levels in reading order, each view placed by the type its file names */
const levels = ["context", "container", "component", "deployment"]
const { views } = JSON.parse(readFileSync(`${target}/light.json`, "utf8"))
const order = readdirSync(`${source}/views`)
  // Read the view files alone
  .filter((file) => /\.ya?ml$/.test(file))
  .map((file) => {
    const id = file.replace(/\.ya?ml$/, "")
    const type = /^type:\s*(\w+)/m.exec(readFileSync(`${source}/views/${file}`, "utf8"))?.[1]
    // Require a level C4 knows for every view file
    if (!levels.includes(type)) throw new Error(`architecture: views/${file} names no C4 level`)
    // Require a view LikeC4 laid out for every view file
    if (!views[id]) throw new Error(`architecture: LikeC4 laid out no view ${id}`)
    return { id, title: views[id].title, level: levels.indexOf(type) }
  })
  .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id))
  .map(({ id, title }) => ({ id, title }))
writeFileSync(`${target}/views.json`, `${JSON.stringify(order, null, 2)}\n`)
console.log(`architecture: laid out the o3s model to ${target}`)
