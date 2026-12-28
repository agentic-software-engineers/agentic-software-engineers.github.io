/**
 * The o3s browser build as the site serves it: the release the site pins in scripts/o3s.release, the API of the build
 * the site starts, and the checks that hold each file of the release to the digest its checksum list names.
 */

/** The file that pins the o3s release whose browser build the site serves, which Renovate moves to each new release. */
export const releaseFile = "scripts/o3s.release"

/** The API version of o3s's browser build the site's terminal starts, as the release's o3s-web.json names it. */
export const apiVersion = 2

/** The manifest each release publishes beside its browser build, which names the files a page loads. */
export const manifestFile = "o3s-web.json"

/** The address the site serves a release's browser build at, a folder of its own for each release. */
export const webFolder = (release) => `/o3s-web/${release}`

/**
 * The digest of every file a checksum list names, by the file's name, from lines of a hex digest, two spaces and the
 * name, as sha256sum and GoReleaser write them.
 * @param {string} text The checksum list.
 */
export function checksums(text) {
  const sums = new Map()
  // Read the digest and the name of every line that holds both
  for (const line of text.split("\n")) {
    const match = line.match(/^([0-9a-f]{64}) [ *](.+)$/)
    // Keep each line that names a digest and a file
    if (match) sums.set(match[2], match[1])
  }
  return sums
}

/**
 * The files a manifest names for a page to load, in their order: the toolchain's loader, the module that starts the
 * build, and the build. A manifest of another API stops the build, as its page would call an API the site leaves out.
 * @param {{ apiVersion: number, load: string[] }} manifest The release's o3s-web.json.
 */
export function loadList(manifest) {
  // Refuse a build whose API the site's terminal leaves out
  if (manifest.apiVersion !== apiVersion) {
    throw new Error(`${manifestFile} names API ${manifest.apiVersion}, the site starts API ${apiVersion}`)
  }
  // Refuse a manifest that names other than a loader, a module and a build
  if (!Array.isArray(manifest.load) || manifest.load.length !== 3) {
    throw new Error(`${manifestFile} names ${manifest.load?.length ?? 0} files to load, the site loads a loader, a module and a build`)
  }
  return manifest.load
}

/**
 * Holds a file's digest to the one the checksum list names, and stops the build on a file the list leaves out or names
 * otherwise.
 * @param {string} name The file's name in the release.
 * @param {string} digest The file's sha256 digest, in hex.
 * @param {Map<string, string>} sums The digests the release's checksum list names.
 */
export function checkDigest(name, digest, sums) {
  const listed = sums.get(name)
  // Refuse a file the checksum list leaves out
  if (!listed) throw new Error(`${name} stays outside the release's checksums.txt`)
  // Refuse a file that differs from its listed digest
  if (listed !== digest) throw new Error(`${name} reads as ${digest}, checksums.txt names ${listed}`)
}
