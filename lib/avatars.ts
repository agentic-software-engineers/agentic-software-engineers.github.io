import type { AvatarLoader } from "@agentic-software-engineers/elements/components"

/* GitHub's avatar host serves each login's picture at the width asked for */
const github = ({ login, width }: { login: string; width: number }) => `https://avatars.githubusercontent.com/${encodeURIComponent(login)}?s=${width}`

/* Each picture is fetched once per login and width, however many pages show it */
const pictures = new Map<string, Promise<string>>()

/** One person's GitHub avatar at the given width, as a data: URI the page carries inside itself. */
function picture(login: string, width: number) {
  const key = `${login}@${width}`
  const cached = pictures.get(key)
  // A picture fetched before serves every later page
  if (cached) return cached
  const fetched = fetch(github({ login, width })).then(async (response) => {
    // Fail the build when GitHub answers with an error, so a page never ships without its picture
    if (!response.ok) throw new Error(`avatar of ${login}: GitHub answered ${response.status}`)
    const type = response.headers.get("content-type") ?? "image/png"
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`
  })
  pictures.set(key, fetched)
  return fetched
}

/**
 * A loader for the Avatars component that serves each person's picture from the page itself, so the page loads from
 * the site alone. It holds the pictures of the given logins at twice the given size, the width Avatars asks for.
 */
export async function avatars(logins: readonly string[], size: number): Promise<AvatarLoader> {
  const width = size * 2
  const loaded = new Map(await Promise.all(logins.map(async (login) => [login, await picture(login, width)] as const)))
  return ({ login }) => loaded.get(login)!
}
