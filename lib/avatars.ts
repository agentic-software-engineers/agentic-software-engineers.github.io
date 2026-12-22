import type { AvatarLoader } from "@agentic-software-engineers/elements/components"

/** The sizes the blog shows avatars at: small on the list of posts, larger over a post. */
export const avatarSizes = { list: 24, post: 32 } as const

/** The widths each avatar is built at, twice each size, the width the Avatars component asks its loader for. */
export const avatarWidths = Object.values(avatarSizes).map((size) => size * 2)

/** Serves each avatar from the site itself, from the file the avatars route builds for that login and width. */
export const avatarLoader: AvatarLoader = ({ login, width }) => `/avatars/${login}-${width}.png`

/** GitHub's address for a login's avatar at the given width. */
export const githubAvatar = (login: string, width: number) => `https://avatars.githubusercontent.com/${encodeURIComponent(login)}?s=${width}`
