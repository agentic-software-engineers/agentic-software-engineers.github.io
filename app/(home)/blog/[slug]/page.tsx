import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft } from "lucide-react"
import { Avatars } from "@agentic-software-engineers/elements/components"

import { getMDXComponents } from "@/components/docs/mdx"
import { authorNames } from "@/lib/authors"
import { avatarLoader, avatarSizes } from "@/lib/avatars"
import { day } from "@/lib/blog"
import { pageMetadata, site } from "@/lib/site"
import { blogSource } from "@/lib/source"

export function generateStaticParams() {
  return blogSource.getPages().map((page) => ({ slug: page.slugs[0] }))
}

export async function generateMetadata(props: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const page = blogSource.getPage([(await props.params).slug])
  // Answer an unknown post's address with the not-found page
  if (!page) notFound()
  return pageMetadata({ title: `${page.data.title} | ${site.name}`, description: page.data.description, path: page.url })
}

/** One post: its day, title and the people who wrote it over the text. */
export default async function PostPage(props: PageProps<"/blog/[slug]">) {
  const page = blogSource.getPage([(await props.params).slug])
  // Answer an unknown post's address with the not-found page
  if (!page) notFound()
  const date = new Date(page.data.date)
  const Body = page.data.body
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <Link href="/blog" className="inline-flex items-center gap-1 text-sm text-fd-muted-foreground hover:text-fd-primary">
        <ChevronLeft className="size-4" /> Blog
      </Link>
      <header className="mt-8 flex flex-col gap-4 border-b pb-8">
        <time dateTime={date.toISOString()} className="text-xs text-fd-muted-foreground">{day.format(date)}</time>
        <h1 className="text-3xl font-semibold">{page.data.title}</h1>
        {page.data.description && <p className="text-lg text-fd-muted-foreground">{page.data.description}</p>}
        <Avatars logins={page.data.authors} names={await authorNames(page.data.authors)} size={avatarSizes.post} loader={avatarLoader} />
      </header>
      <article className="prose mt-8">
        <Body components={getMDXComponents()} />
      </article>
    </div>
  )
}
