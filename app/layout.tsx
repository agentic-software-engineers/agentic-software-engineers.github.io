import type { Metadata } from "next"

import { Provider } from "@/components/provider"
import { ReposProvider } from "@/components/site-source"
import { productRepos } from "@/lib/repos"

import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL("https://agentic-software-engineers.com"),
  title: "Agentic Software Engineers",
  description:
    "Fail fast. Fix faster. Ship fastest. Secure. Open-source tools for engineering with AI agents, locked down by default.",
  openGraph: {
    type: "website",
    siteName: "Agentic Software Engineers",
    url: "/",
    title: "Agentic Software Engineers",
    description: "Fail fast. Fix faster. Ship fastest. Secure.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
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
