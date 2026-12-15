import * as icons from "simple-icons"

import { cn } from "@/lib/utils"

const bySlug = new Map(Object.values(icons).map((icon) => [icon.slug, icon]))

/** The contrast of a colour against black, after WCAG 2. */
function contrastOnBlack(hex: string) {
  const [r, g, b] = [0, 2, 4].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) / 0.05
}

/**
 * A tool's mark from simple-icons at 16 px, in the brand's colour. A mark below the 3:1 contrast WCAG asks of graphics
 * takes the text colour in the dark theme.
 */
export function SimpleIcon({ slug }: { slug: string }) {
  const icon = bySlug.get(slug)
  // Name the slug at build time, when the pinned simple-icons lacks it
  if (!icon) throw new Error(`simple-icons has no mark "${slug}"`)
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={{ "--mark": `#${icon.hex}` } as React.CSSProperties}
      className={cn("size-4 shrink-0 fill-(--mark)", contrastOnBlack(icon.hex) < 3 && "dark:fill-current")}>
      <path d={icon.path} />
    </svg>
  )
}
