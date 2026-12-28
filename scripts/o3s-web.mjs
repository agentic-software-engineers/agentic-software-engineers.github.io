/**
 * Brings the o3s browser build into the site: takes the release scripts/o3s.release pins, reads the files its
 * o3s-web.json names for a page to load, and writes the manifest and each of those files to public/o3s-web/<release>,
 * every one checked against the digest the release's checksums.txt names. A folder whose files already match keeps them.
 */
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { checkDigest, checksums, loadList, manifestFile, releaseFile, webFolder } from "../lib/o3s-web.mjs"

const release = readFileSync(releaseFile, "utf8").trim()
const assets = `https://github.com/agentic-software-engineers/o3s/releases/download/${release}`
const target = `public${webFolder(release)}`
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex")

/** Downloads a file of the release. */
async function download(name) {
  const res = await fetch(`${assets}/${name}`)
  // Fail the build when the release answers with an error
  if (!res.ok) throw new Error(`o3s ${release} answers ${res.status} for ${name}`)
  return Buffer.from(await res.arrayBuffer())
}

/** A file of the release, from the folder when it matches its digest there, or else downloaded and checked. */
async function bring(name, sums) {
  const local = `${target}/${name}`
  // Keep a file the folder already holds at its listed digest
  if (existsSync(local) && sums.get(name) === digest(readFileSync(local))) return readFileSync(local)
  const bytes = await download(name)
  checkDigest(name, digest(bytes), sums)
  writeFileSync(local, bytes)
  return bytes
}

const sums = checksums((await download("checksums.txt")).toString("utf8"))
mkdirSync(target, { recursive: true })
// Let go of the folders of every other release
for (const other of readdirSync("public/o3s-web").filter((name) => name !== release)) rmSync(`public/o3s-web/${other}`, { recursive: true })
const load = loadList(JSON.parse((await bring(manifestFile, sums)).toString("utf8")))
// Bring each file the manifest names, in its order
for (const name of load) await bring(name, sums)
console.log(`o3s-web: ${[manifestFile, ...load].join(", ")} of o3s ${release} checked into ${target}`)
