import type { Metadata } from "next"

import { Provider } from "@/components/provider"
import { ReposProvider } from "@/components/site-source"
import { productRepos } from "@/lib/repos"
import { pageMetadata, site, siteTitle } from "@/lib/site"

import "./globals.css"

/* The landing page's metadata, which every other page replaces with its own, under the site's title template */
export const metadata: Metadata = {
  metadataBase: new URL("https://agentic-software-engineers.com"),
  ...pageMetadata({
    title: site.name,
    path: "/",
  }),
  title: siteTitle,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // Let the provider set the theme class on this element, and let Next.js open each new page at its top at once, while
    // links within a page keep scrolling smoothly
    <html lang="en" className="font-sans antialiased" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="flex min-h-svh flex-col">
        <Provider>
          <ReposProvider repos={await productRepos()}>{children}</ReposProvider>
        </Provider>
      </body>
    </html>
  )
}
