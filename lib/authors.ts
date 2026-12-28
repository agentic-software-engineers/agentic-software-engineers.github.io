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
function displayName(login: string) {
  // Ask GitHub once for each login, however many pages name it
  if (!profiles.has(login)) profiles.set(login, fetchName(login))
  return profiles.get(login)!
}

/** The address of a login's GitHub profile. */
const profileUrl = (login: string) => `https://github.com/${encodeURIComponent(login)}`

/** A post's author: the GitHub login, the name its profile shows and the profile's address. */
export interface Author {
  login: string
  name: string
  url: string
}

/* The order English readers expect names in, as the site's language sorts them */
const byName = new Intl.Collator("en")

/** A post's authors alphabetically by the names they show, and by login where two show the same name. */
export async function postAuthors(logins: string[]): Promise<Author[]> {
  const authors = await Promise.all(logins.map(async (login) => ({ login, name: await displayName(login), url: profileUrl(login) })))
  return authors.sort((a, b) => byName.compare(a.name, b.name) || byName.compare(a.login, b.login))
}

/** The authors as the Avatars component takes them: their logins in order and the name of each login. */
export const avatarsOf = (authors: Author[]) => ({
  logins: authors.map(({ login }) => login),
  names: Object.fromEntries(authors.map(({ login, name }) => [login, name])),
})
