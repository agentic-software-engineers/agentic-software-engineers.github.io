import { site } from "@/lib/site"

export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto max-w-(--fd-layout-width) px-4 py-8 text-center text-sm text-muted-foreground sm:text-left">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
      </div>
    </footer>
  )
}
