/* Icons for the screen tools, drawn as one family: each is the small window of a saved screen with the tool's sign on it */
import type { SVGProps } from "react"

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4" {...props}>
      {children}
    </svg>
  )
}

/* The window frame every icon starts from, with its bar */
const frame = (
  <>
    <rect x="1.5" y="2.5" width="13" height="11" rx="2" />
    <path d="M1.5 5.5h13" />
  </>
)

/* Save: the window taken down as a file */
export function SaveIcon() {
  return (
    <Icon>
      {frame}
      <path d="M8 7.5v4M6 9.75l2 2 2-2" />
    </Icon>
  )
}

/* Copy: a second window behind the first */
export function CopyIcon() {
  return (
    <Icon>
      <path d="M4.5 4.5V3a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 14.5 3v6A1.5 1.5 0 0 1 13 10.5h-1.5" />
      <rect x="1.5" y="5.5" width="10" height="9" rx="1.5" />
      <path d="M1.5 8h10" />
    </Icon>
  )
}

/* Issue: the window with a note pinned to it */
export function IssueIcon() {
  return (
    <Icon>
      {frame}
      <path d="M8 7.25v2.75" />
      <circle cx="8" cy="11.9" r="0.7" fill="currentColor" stroke="none" />
    </Icon>
  )
}
