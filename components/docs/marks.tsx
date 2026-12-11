import { Check, Contrast, X } from "lucide-react"
import type { ReactElement } from "react"

// a mark a comparison cell holds in place of words: the symbol written in the markdown, its meaning and its icon
export type Mark = { symbol: string; name: string; icon: ReactElement }

export const marks: Mark[] = [
  { symbol: "✅", name: "Native", icon: <Check className="size-4 text-fd-primary" strokeWidth={2.5} /> },
  { symbol: "🟡", name: "Hackable", icon: <Contrast className="size-4 text-fd-warning [&_path]:fill-current" /> },
  { symbol: "❌", name: "Unsupported", icon: <X className="size-4 text-fd-muted-foreground" /> },
]

// the mark a cell's words stand for, if they stand for one
export const markOf = (words: string) => marks.find((mark) => mark.symbol === words.replace(/\uFE0F/g, "").trim())
