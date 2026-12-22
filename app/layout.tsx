import type { Metadata } from "next"

import { Provider } from "@/components/provider"
import { ReposProvider } from "@/components/site-source"
import { productRepos } from "@/lib/repos"
import { pageMetadata } from "@/lib/site"

import "./globals.css"

/* The landing page's metadata, which every other page replaces with its own */
export const metadata: Metadata = {
  metadataBase: new URL("https://agentic-software-engineers.com"),
  ...pageMetadata({
    title: "Agentic Software Engineers",
    path: "/",
  }),
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // Let the provider set the theme class on this element
    <html lang="en" className="font-sans antialiased" suppressHydrationWarning>
      <body className="flex min-h-svh flex-col">
        <Provider>
          <ReposProvider repos={await productRepos()}>{children}</ReposProvider>
        </Provider>
      </body>
    </html>
  )
}
