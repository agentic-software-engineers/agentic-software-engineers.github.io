/**
 * Writes the o3s introduction's Windows steps as two PowerShell scripts a Windows runner follows them with: admin.ps1
 * for the steps that ask for an administrator, and user.ps1 for the rest, up to the shell in the cage. Each command
 * runs as the page writes it, and its outcome goes to a results file beside its title, so a run names every command
 * that fails as written. The shell in the cage reads a probe that proves it opened, as a runner has no one to type.
 * Usage: node scripts/windows-steps.mjs <page.mdx> <folder>
 */
import { readFileSync, writeFileSync } from "node:fs"
import { platformSteps } from "../lib/steps.mjs"

const [page, folder] = process.argv.slice(2)
const last = "o3s cage shell"
// End the shell with its input, as a piped line reaches it with a carriage return
const probe = { [last]: "'echo o3s-cage-open' | " }
const quote = (text) => `'${text.replaceAll("'", "''")}'`

/** The lines that run one command and note its outcome beside the step's title. */
function run(title, command) {
  return [
    `Write-Output ${quote(`> ${command}`)}`,
    "$global:LASTEXITCODE = 0",
    `try { ${probe[command] ?? ""}${command}; $ok = $? -and $LASTEXITCODE -eq 0 } catch { Write-Output $_; $ok = $false }`,
    `Add-Content -Path $results -Value ("{0}\`t{1}\`t{2}" -f ${quote(title)}, ${quote(command)}, $ok)`,
  ]
}

const scripts = { admin: [], user: [] }
let done = false
// Follow each step for Windows, up to the shell in the cage
for (const { title, admin, commands } of platformSteps(readFileSync(page, "utf8"), "windows")) {
  // Run each command of the step until the shell in the cage has run
  for (const command of commands) {
    // Stop after the shell in the cage
    if (done) break
    scripts[admin ? "admin" : "user"].push(...run(title, command))
    done = command === last
  }
}
// Stop on a page whose Windows steps never reach the shell in the cage
if (!done) throw new Error(`${page} holds no Windows steps that reach ${last}`)
// Write each script, which takes its results file as its one parameter
for (const [name, lines] of Object.entries(scripts)) {
  writeFileSync(`${folder}/${name}.ps1`, ["param([string]$results)", ...lines, ""].join("\r\n"))
}
console.log(`windows-steps: ${scripts.admin.length / 4} commands as an administrator, ${scripts.user.length / 4} as the user`)
