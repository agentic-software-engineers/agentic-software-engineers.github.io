/** A login's profile as GitHub shows it to everyone. */
type Profile = { name: string | null }

const profiles = new Map<string, Promise<string>>()

async function fetchName(login: string) {
  const token = process.env.GITHUB_TOKEN
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  // Fail the build when GitHub answers with an error, so every page names its authors the same way
  if (!res.ok) throw new Error(`GitHub API ${res.status} for the user ${login}`)
  const { name } = (await res.json()) as Profile
  return name?.trim() || login
}

/** The name a login shows on its public GitHub profile, or the login where the profile names none, read once a build. */
export function displayName(login: string) {
  // Ask GitHub once for each login, however many pages name it
  if (!profiles.has(login)) profiles.set(login, fetchName(login))
  return profiles.get(login)!
}

/** The address of a login's GitHub profile. */
export const profileUrl = (login: string) => `https://github.com/${encodeURIComponent(login)}`

/** The display name of each login, keyed by login, for the Avatars component's names. */
export async function authorNames(logins: string[]) {
  return Object.fromEntries(await Promise.all(logins.map(async (login) => [login, await displayName(login)] as const)))
}
