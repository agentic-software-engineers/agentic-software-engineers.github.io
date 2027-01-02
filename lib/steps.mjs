/**
 * The steps of a docs page as a reader of one platform follows them: each step's title, whether it asks for an
 * administrator, and its commands in order, from the blocks written for every platform and for that platform alone.
 */

/* The blocks a page writes for some platforms, by the platforms' ids */
const platformBlock = /<Platform only="([^"]+)">([\s\S]*?)<\/Platform>/g
/* The code blocks a reader runs in a shell */
const commandBlock = /```(?:sh|powershell)\n([\s\S]*?)```/g
/* A value the reader puts in for themselves, such as <name> */
const placeholder = /<[a-z-]+>/

/**
 * The steps of a page for one platform.
 * @param {string} page The page's MDX.
 * @param {string} platform The platform's id.
 * @returns {{ title: string, admin: boolean, commands: string[] }[]}
 */
export function platformSteps(page, platform) {
  return page
    .replaceAll("\r\n", "\n")
    .split('<div className="fd-step">')
    .slice(1)
    .map((step) => {
      // Keep the blocks written for the platform, and leave out the blocks of the others
      const text = step.replace(platformBlock, (_, only, body) => (only.split(" ").includes(platform) ? body : ""))
      const commands = [...text.matchAll(commandBlock)]
        .map(([, body]) => body.trim())
        // Keep the blocks that run as written, and leave out the ones waiting for the reader's own values
        .filter((body) => !placeholder.test(body))
        .flatMap((body) => body.split("\n"))
      return { title: text.match(/^## (.+)$/m)?.[1] ?? "", admin: /as an administrator/.test(text), commands }
    })
}
