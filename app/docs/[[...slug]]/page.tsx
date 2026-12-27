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
import { PlatformTabs } from "@/components/docs/platform"
import { JsonLd } from "@/components/json-ld"
import { SiteSource } from "@/components/site-source"
import { docsChange } from "@/lib/changes"
import { pageMetadata, type PageInfo } from "@/lib/site"
import { markdownUrl, neighbours, project, projectImage, siteUrl, source } from "@/lib/source"
import { article } from "@/lib/structured-data"

/** What a docs page says about itself, with its project's card as its picture, which its metadata and its structured data both read. */
async function docsInfo(page: NonNullable<ReturnType<typeof source.getPage>>): Promise<PageInfo> {
  const owner = project(page)
  // Show the card of the page's project, and the site's card for a page outside every project
  const image = owner ? await projectImage(owner) : undefined
  return { title: page.data.title, description: page.data.description, path: page.url, image }
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const params = await props.params
  const page = source.getPage(params.slug)
  // Show the not-found page for a path outside the docs
  if (!page) notFound()

  const { body: MDX, toc } = await page.data.load()
  // Offer the platform tabs on pages with content for one platform
  const platformed = /<Platform(Name)?\b/.test(await page.data.getText("raw"))

  return (
    <DocsPage
      toc={toc}
      full={page.data.full}
      // Show the project's repository above the page's contents wherever the contents column shows
      tableOfContent={{ header: <SiteSource className="mb-6 w-full" /> }}
      // Link the previous and next page within the project, aligned to the start as the page reads
      footer={{ items: neighbours(page.url), className: "[&_a]:text-start [&_a>div]:self-start" }}
    >
      {/* Below that width, the repository leads the page and scrolls away with it */}
      <SiteSource className="w-full xl:hidden" />
      <JsonLd data={article(await docsInfo(page), { modified: docsChange(page) })} />
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      {/* the page actions, sharing the full width on phones, and the platform tabs below them */}
      <div className={platformed ? "flex flex-col gap-4" : "border-b pb-6"}>
        <div className="flex flex-row items-center gap-2">
          <MarkdownCopyButton markdownUrl={markdownUrl(page.url)} className="max-md:flex-1" />
          <OpenIn pageUrl={`${siteUrl}${page.url}`} className="max-md:flex-1" />
        </div>
        {platformed && <PlatformTabs />}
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

  const info = await docsInfo(page)
  const owner = project(page)
  // Name the page's project in front of the docs, and the docs alone for a page outside every project
  const docs = owner ? `${owner.name} Docs` : "Docs"
  return pageMetadata({ ...info, title: `${info.title} · ${docs}` })
}
