import { globSync } from "node:fs"
import { dirname, sep } from "node:path"
import type { MetadataRoute } from "next"

import { architecturePage, architectureViews } from "@/lib/architecture"
import { architectureChange, docsChange, postChange, screensChange } from "@/lib/changes"
import { blogSource, siteUrl, source } from "@/lib/source"

export const dynamic = "force-static"

/* The app's own pages with a fixed address, read from its routes: route groups add nothing to the address,
   a route with a parameter belongs to the content source that fills it, and the preview test stays out of search */
function routes() {
  return globSync("app/**/page.{md,mdx,ts,tsx}")
    .map((file) => dirname(file).split(sep).slice(1).filter((part) => !/^\(.*\)$/.test(part)))
    .filter((parts) => !parts.some((part) => part.startsWith("[")))
    .map((parts) => `/${parts.join("/")}`)
    .filter((path) => path !== "/preview-test")
}

/**
 * Lists every page of the site so search engines can find each one, with the day each content page last changed. The
 * blog changes with its newest change to a post, the architecture with o3s's architecture folder, the screen map with
 * o3s's recorded screens, and the other fixed pages, drawn from many files, name no day.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = blogSource.getPages().map((page) => ({ url: page.url, lastModified: postChange(page.path) }))
  const docs = source.getPages().map((page) => ({ url: page.url, lastModified: docsChange(page) }))
  const architecture = ["/architecture/o3s", ...architectureViews.map(({ id }) => architecturePage(id))].map((url) => ({ url, lastModified: architectureChange() }))
  const screens = [{ url: "/screens/o3s", lastModified: screensChange() }]
  const newest = Math.max(...posts.map((post) => post.lastModified.getTime()))
  // The blog dates itself by its newest change once it holds a post
  const blog = posts.length ? [{ url: "/blog", lastModified: new Date(newest) }] : []
  const known = new Map([...posts, ...docs, ...architecture, ...screens, ...blog].map((page) => [page.url, page.lastModified]))
  const pages = [...new Set([...routes(), ...known.keys()])].sort()
  return pages.map((url) => ({ url: `${siteUrl}${url === "/" ? "" : url}`, lastModified: known.get(url) }))
}
