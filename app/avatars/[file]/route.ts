import sharp from "sharp"

import { avatarWidths, githubAvatar } from "@/lib/avatars"
import { blogSource } from "@/lib/source"

export const revalidate = false
/** The routes are exactly the files built here, and any other path answers 404. */
export const dynamicParams = false

/** One author's avatar at one width, fetched from GitHub when the site builds and served as a PNG file of the site. */
export async function GET(_req: Request, { params }: RouteContext<"/avatars/[file]">) {
  const { file } = await params
  const [, login, width] = /^(.+)-(\d+)\.png$/.exec(file)!
  const size = Number(width)
  const response = await fetch(githubAvatar(login, size))
  // Fail the build when GitHub answers with an error, so a page never ships without its picture
  if (!response.ok) throw new Error(`avatar of ${login}: GitHub answered ${response.status}`)
  // GitHub answers in the picture's own format, so each one is drawn again as a PNG at exactly the width its name gives
  const png = await sharp(Buffer.from(await response.arrayBuffer())).resize(size, size).png().toBuffer()
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png" } })
}

export function generateStaticParams() {
  const authors = new Set(blogSource.getPages().flatMap((page) => page.data.authors))
  // Build every author at every width the blog shows
  return [...authors].flatMap((login) => avatarWidths.map((width) => ({ file: `${login}-${width}.png` })))
}
