import type { Page } from "fumadocs-core/source"
import { pageSchema } from "fumadocs-core/source/schema"
import { z } from "zod"

/** A post's frontmatter: the page's title, the day it went out and the GitHub logins of the people who wrote it. */
export const blogPageSchema = pageSchema.extend({
  date: z.iso.date().or(z.date()),
  authors: z.array(z.string().regex(/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i, "a GitHub login")).min(1),
})

export interface BlogPost {
  url: string
  title: string
  description?: string
  date: Date
  authors: string[]
}

type BlogPage = Pick<Page<undefined, z.output<typeof blogPageSchema>>, "url" | "data">

/** The posts newest first. */
export function getPosts(pages: BlogPage[]): BlogPost[] {
  return pages
    .map(({ url, data }) => ({ url, title: data.title, description: data.description, date: new Date(data.date), authors: data.authors }))
    .sort((a, b) => b.date.getTime() - a.date.getTime())
}

/** The day a post went out, as readers read it. */
export const day = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" })
