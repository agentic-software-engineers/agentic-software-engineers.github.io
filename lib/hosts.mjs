/**
 * The hosts the site publishes to, each with the limits it serves a site within, every one named with its source, and
 * the check that holds the built site to all of them at once.
 */

/** Sizes in bytes, in the units the hosts write them in. */
const MiB = 1024 * 1024

/**
 * @typedef {object} Host
 * @property {string} name The host, as problems name it.
 * @property {string} source The page that names the host's limits.
 * @property {number} [site] The bytes of the whole published site the host serves.
 * @property {number} [file] The bytes of a single file the host serves.
 * @property {number} [files] The number of files of the whole published site the host serves.
 */

/** @type {Host[]} */
export const hosts = [
  {
    name: "Cloudflare Workers static assets",
    source: "https://developers.cloudflare.com/workers/platform/limits/",
    // Each file up to 25 MiB, and up to 20,000 files per Worker version on Workers Free, the stricter of the two plans
    file: 25 * MiB,
    files: 20_000,
  },
]

/**
 * Whatever keeps a host from serving the site: the whole site, its number of files or a single file beyond the host's
 * limits.
 * @param {{ path: string, size: number }[]} files Every file of the built site, by its path in the site.
 * @param {Host[]} [list] The hosts to check against.
 */
export function checkHosts(files, list = hosts) {
  const problems = []
  const total = files.reduce((sum, { size }) => sum + size, 0)
  // Hold the site to the limits of each host
  for (const host of list) {
    // Name a site larger than the host serves
    if (host.site !== undefined && total > host.site) {
      problems.push(`the site holds ${total} bytes, ${host.name} serves up to ${host.site} (${host.source})`)
    }
    // Name a site of more files than the host serves
    if (host.files !== undefined && files.length > host.files) {
      problems.push(`the site holds ${files.length} files, ${host.name} serves up to ${host.files} (${host.source})`)
    }
    // Name each file larger than the host serves
    for (const { path, size } of files) {
      // Name a file beyond the host's limit for one file
      if (host.file !== undefined && size > host.file) {
        problems.push(`${path} holds ${size} bytes, ${host.name} serves files up to ${host.file} (${host.source})`)
      }
    }
  }
  return problems
}
