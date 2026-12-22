/**
 * Turns the architecture o3s publishes in docs/architecture into the models the architecture page draws: for each mode,
 * elements writes a LikeC4 project with the layout each view's places give, LikeC4 checks it holds no warning and no
 * layout drift, and LikeC4 lays it out into public/architecture/o3s/model.<mode>.json for the page to fetch. The views go
 * to .architecture/views.json in the order C4 reads them, from the system's context down to where it is deployed.
 */
import { execFileSync } from "node:child_process"
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"

const source = ".products/o3s/docs/architecture"
const target = ".architecture"
const models = "public/architecture/o3s"

/** One command of a package the site installs, with its output in the build log. */
const run = (command, ...args) => execFileSync(`node_modules/.bin/${command}`, args, { stdio: "inherit" })

rmSync(target, { recursive: true, force: true })
rmSync(models, { recursive: true, force: true })
mkdirSync(models, { recursive: true })
// Build the model once for each theme, as each export carries one theme's colors
for (const mode of ["dark", "light"]) {
  const project = `${target}/${mode}`
  run("elements", "likec4", "--mode", mode, source, project)
  run("likec4", "validate", "--max-warnings", "0", project)
  run("likec4", "export", "json", "--no-use-dot", "-o", `${target}/${mode}.json`, project)
  const model = JSON.parse(readFileSync(`${target}/${mode}.json`, "utf8"))
  // The page shows the views o3s draws, without the overview LikeC4 adds on its own
  delete model.views.index
  // The site serves the label fonts itself, so the model keeps its label styles and leaves the font files to the site
  const css = model.project.styles.customCss
  css.content = css.content.replace(/@font-face\s*\{[^}]*\}\s*/g, "")
  writeFileSync(`${models}/model.${mode}.json`, JSON.stringify(model))
}

/* The C4 levels in reading order, each view placed by the type its file names */
const levels = ["context", "container", "component", "deployment"]
const { views } = JSON.parse(readFileSync(`${models}/model.light.json`, "utf8"))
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
console.log(`architecture: laid out the o3s model to ${models}`)
