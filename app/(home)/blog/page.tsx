import type { Metadata } from "next"
import Link from "next/link"
import { Avatars } from "@agentic-software-engineers/elements/components"

import { authorNames } from "@/lib/authors"
import { avatarLoader, avatarSizes } from "@/lib/avatars"
import { day, getPosts } from "@/lib/blog"
import { pageMetadata, site } from "@/lib/site"
import { blogSource } from "@/lib/source"

export const metadata: Metadata = pageMetadata({ title: `Blog | ${site.name}`, description: "Posts from the community.", path: "/blog" })

/** The blog: every post newest first, each with its day and the people who wrote it. */
export default async function BlogPage() {
  const posts = getPosts(blogSource.getPages())
  const names = await authorNames([...new Set(posts.flatMap((post) => post.authors))])
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold">Blog</h1>
      <ol className="mt-10 flex flex-col gap-4">
        {posts.map((post) => (
          <li key={post.url} className="relative flex flex-col gap-3 rounded-xl border bg-fd-card p-5 transition-colors hover:border-fd-primary">
            <time dateTime={post.date.toISOString()} className="text-xs text-fd-muted-foreground">{day.format(post.date)}</time>
            <Link href={post.url} className="text-lg font-semibold after:absolute after:inset-0">{post.title}</Link>
            {post.description && <p className="text-fd-muted-foreground">{post.description}</p>}
            <Avatars logins={post.authors} names={names} size={avatarSizes.list} loader={avatarLoader} className="relative w-fit" />
          </li>
        ))}
      </ol>
    </div>
  )
}
