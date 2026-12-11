import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
} from "fumadocs-ui/layouts/notebook/page"
import { createRelativeLink } from "fumadocs-ui/mdx"

import { getMDXComponents } from "@/components/docs/mdx"
import { OpenIn } from "@/components/docs/open-in"
import { markdownUrl, siteUrl, source } from "@/lib/source"

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const params = await props.params
  const page = source.getPage(params.slug)
  // Show the not-found page for a path outside the docs
  if (!page) notFound()

  const MDX = page.data.body

  return (
    <DocsPage
      toc={page.data.toc}
      full={page.data.full}
      // Align the links to the previous and next page to the start, as the page reads
      footer={{ className: "[&_a]:text-start [&_a>div]:self-start" }}
    >
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      {/* the page actions, sharing the full width on phones */}
      <div className="flex flex-row items-center gap-2 border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl(page.url)} className="max-md:flex-1" />
        <OpenIn pageUrl={`${siteUrl}${page.url}`} className="max-md:flex-1" />
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            // Resolve links to other pages from their relative file paths
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  )
}

export async function generateStaticParams() {
  return source.generateParams()
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
  const params = await props.params
  const page = source.getPage(params.slug)
  // Show the not-found page for a path outside the docs
  if (!page) notFound()

  return {
    title: `${page.data.title} · Docs`,
    description: page.data.description,
  }
}
