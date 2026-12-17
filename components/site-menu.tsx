"use client"

import type * as PageTree from "fumadocs-core/page-tree"
import { createContext, use } from "react"
import { usePathname } from "fumadocs-core/framework"
import { Menu, X } from "lucide-react"
import { buttonVariants } from "fumadocs-ui/components/ui/button"
import {
  SidebarDrawerContent,
  SidebarDrawerOverlay,
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  SidebarViewport,
  useFolderDepth,
  useSidebar,
} from "fumadocs-ui/components/sidebar/base"
import { createPageTreeRenderer } from "fumadocs-ui/components/sidebar/page-tree"
import { TreeContextProvider } from "fumadocs-ui/contexts/tree"
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch"

import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** The button that opens the site's menu on phones, the same on every page. */
export function MenuTrigger({ className }: { className?: string }) {
  return (
    <SidebarTrigger aria-label="Menu" className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "[&_svg]:size-(--icon-size)", className)}>
      <Menu />
    </SidebarTrigger>
  )
}

/* The depth of a project's folder, inside Docs */
const projectDepth = 2

/* The rows of the menu, drawn as the Fumadocs docs sidebar draws its own, each level indented one step further. */
const row = "relative flex flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0 transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none"
const current = "data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary data-[active=true]:hover:transition-colors"
const marked = "data-[active=true]:before:absolute data-[active=true]:before:inset-y-2.5 data-[active=true]:before:inset-s-7 data-[active=true]:before:w-px data-[active=true]:before:bg-fd-primary data-[active=true]:before:content-['']"
/* A project's pages start in line with the project's title after its mark, one step deeper than Fumadocs indents them */
const indent = (level: number) => ({ paddingInlineStart: `calc(${2 + 3 * (level >= projectDepth ? level + 1 : level)} * var(--spacing))` })
/* The folders on the way to the page shown stand out of the muted rows, and the project holding it is set as the card
   Fumadocs' sidebar tabs set the chosen project in, so Docs, the project and the page read as one path. */
const onPath = "font-medium text-fd-foreground"
const project = "border bg-fd-secondary/50"

/** Whether the folder around a row lies on the way to the page shown. */
const OnPath = createContext(false)

function Folder({ active = false, ...props }: React.ComponentProps<typeof SidebarFolder>) {
  return (
    <OnPath value={active}>
      <SidebarFolder active={active} {...props} />
    </OnPath>
  )
}

function FolderContent({ children, ...props }: React.ComponentProps<typeof SidebarFolderContent>) {
  const depth = useFolderDepth()
  return (
    <SidebarFolderContent {...props} className={cn("relative", depth === projectDepth && "before:absolute before:inset-y-1 before:inset-s-7 before:w-px before:bg-fd-border before:content-['']")}>
      <div className="flex flex-col gap-0.5 pt-0.5">{children}</div>
    </SidebarFolderContent>
  )
}

function FolderTrigger(props: React.ComponentProps<typeof SidebarFolderTrigger>) {
  const depth = useFolderDepth()
  const active = use(OnPath)
  return <SidebarFolderTrigger {...props} className={cn(row, "w-full", active && onPath, active && depth === projectDepth && project)} style={indent(depth - 1)} />
}

function FolderLink(props: React.ComponentProps<typeof SidebarFolderLink>) {
  const depth = useFolderDepth()
  const active = use(OnPath)
  return <SidebarFolderLink {...props} className={cn(row, current, active && onPath, active && depth === projectDepth && project, depth > projectDepth && marked, "w-full")} style={indent(depth - 1)} />
}

function Item({ className, ...props }: React.ComponentProps<typeof SidebarItem>) {
  const depth = useFolderDepth()
  return <SidebarItem {...props} className={cn(row, current, depth >= projectDepth && marked, className)} style={indent(depth)} />
}

function Separator(props: React.ComponentProps<typeof SidebarSeparator>) {
  const depth = useFolderDepth()
  return <SidebarSeparator {...props} className="mt-6 mb-1.5 inline-flex items-center gap-2 px-2 empty:mb-0" style={indent(depth)} />
}

const PageTreeRows = createPageTreeRenderer({
  SidebarFolder: Folder,
  SidebarFolderContent: FolderContent,
  SidebarFolderLink: FolderLink,
  SidebarFolderTrigger: FolderTrigger,
  SidebarItem: Item,
  SidebarSeparator: Separator,
})

/**
 * The site's menu on phones, the same on every page: the site's links, with Docs opening in place to the page tree of
 * every product. On a docs page Docs stands open at the page shown. The links to the landing page's sections close the
 * menu, as they lead within the page.
 */
export function SiteMenuDrawer({ tree }: { tree: PageTree.Root }) {
  const { setOpen } = useSidebar()
  const pathname = usePathname()
  return (
    <TreeContextProvider tree={tree}>
      <SidebarDrawerOverlay className="fixed inset-0 z-40 backdrop-blur-xs data-[state=closed]:animate-fd-fade-out data-[state=open]:animate-fd-fade-in" />
      <SidebarDrawerContent className="fixed inset-y-0 inset-e-0 z-40 flex w-[85%] max-w-[380px] flex-col border-s bg-fd-background text-[0.9375rem] shadow-lg data-[state=closed]:animate-fd-sidebar-out data-[state=open]:animate-fd-sidebar-in">
        <div className="flex flex-col gap-3 p-4 pb-2">
          <SidebarTrigger className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "ms-auto text-fd-muted-foreground" })}>
            <X className="size-4" />
          </SidebarTrigger>
        </div>
        <SidebarViewport>
          {site.nav.map((item) =>
            item.url === "/docs" ? (
              <Folder key={item.url} active={pathname.startsWith("/docs")}>
                <FolderTrigger>{item.text}</FolderTrigger>
                <FolderContent>
                  <PageTreeRows />
                </FolderContent>
              </Folder>
            ) : (
              <Item key={item.url} href={item.url} onClick={() => setOpen(false)}>
                {item.text}
              </Item>
            ),
          )}
        </SidebarViewport>
        {/* The light, dark and system switch at the foot, as Fumadocs ends the docs drawer */}
        <div className="flex flex-row items-center justify-end border-t p-4 pt-2 text-fd-muted-foreground">
          <ThemeSwitch mode="light-dark-system" />
        </div>
      </SidebarDrawerContent>
    </TreeContextProvider>
  )
}

/** The landing page's frame for the menu: it holds the menu's open state for the navbar's button and the drawer. */
export function HomeMenu({ tree, children }: { tree: PageTree.Root; children: React.ReactNode }) {
  return (
    <SidebarProvider>
      {children}
      <SiteMenuDrawer tree={tree} />
    </SidebarProvider>
  )
}
