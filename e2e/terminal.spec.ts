import { expect, type Page, test } from "@playwright/test"

/* The terminal page, which loads the browser build of o3s before its menu runs */
const path = "/terminal/o3s"

/* How long the page may take to load the build and start the menu */
const start = { timeout: 120_000 }

/** The rows the terminal shows. */
const rows = (page: Page) => page.locator(".xterm-rows")

/** The row the menu marks as the chosen one. */
const chosen = (page: Page) => rows(page).locator("div", { hasText: "❯" })

/** Opens the terminal page and waits until the menu runs in it. */
async function openTerminal(page: Page) {
  await page.goto(path)
  await expect(page.locator("[data-terminal='running']")).toBeVisible(start)
  await expect(rows(page)).toContainText("What do you want to do?", start)
}

/** Makes the page's home with the choices the menu recommends: the home in the browser, under its default name. */
async function makeHome(page: Page) {
  await page.keyboard.press("Enter")
  await expect(rows(page)).toContainText("Which isolation does the home run in?")
  await page.keyboard.press("Enter")
  await expect(rows(page)).toContainText("Create the home?")
  await page.keyboard.press("Enter")
  await expect(rows(page)).toContainText("Created the o3s home", start)
}

// The terminal page names itself the o3s demo, in its heading and in its title.
test("the terminal page is titled the o3s demo", async ({ page }) => {
  await page.goto(path)

  const heading = page.getByRole("heading", { level: 1 })

  await expect(heading).toHaveText("o3s demo")
  await expect(page).toHaveTitle(/^o3s demo/)
})

// The terminal page shows the o3s menu in its terminal.
test("the terminal shows the o3s menu", async ({ page }) => {
  await openTerminal(page)

  const shown = rows(page)

  await expect(shown).toContainText("What do you want to do?")
  await expect(chosen(page)).toContainText("init")
})

// A key the user types moves the menu's choice.
test("a key moves the menu's choice", async ({ page }) => {
  await openTerminal(page)

  await page.keyboard.press("ArrowDown")

  await expect(chosen(page)).toContainText("credential")
})

// The home the menu made stays in the browser, and the menu runs on it again after a reload.
test("the menu keeps its home after a reload", async ({ page }) => {
  await openTerminal(page)
  await makeHome(page)

  await page.reload()

  await expect(page.locator("[data-terminal='running']")).toBeVisible(start)
  await expect(rows(page)).toContainText("What do you want to do?", start)
  await expect(rows(page)).not.toContainText("make this folder a home")
})

// A user who leaves the menu starts it again from the page.
test("the menu starts again after the user leaves it", async ({ page }) => {
  await openTerminal(page)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("status")).toContainText("You left the o3s menu.")

  await page.getByRole("button", { name: "Start again" }).click()

  await expect(page.locator("[data-terminal='running']")).toBeVisible()
  await expect(rows(page)).toContainText("What do you want to do?")
})

// The navbar's Demo link leads to the terminal page, on phones through the menu.
test("the navbar's Demo link leads to the terminal", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" })
  const menu = page.locator("header button[aria-label='Menu']")
  // Phones reach the navbar's links through the menu
  if (await menu.isVisible()) await menu.click()

  await page.getByRole("link", { name: "Demo", exact: true }).locator("visible=true").first().click()

  await page.waitForURL(/\/terminal\/o3s$/, { waitUntil: "commit" })
  await expect(page.locator("[data-terminal]")).toBeVisible(start)
})

// On a touch screen, the key row under the terminal moves the menu's choice and selects it, as arrow keys and Enter do,
// and the terminal keeps its focus.
test("the key row moves and selects on a touch screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the key row shows on touch screens alone")
  await openTerminal(page)

  await page.getByRole("button", { name: "Down" }).tap()
  await expect(chosen(page)).toContainText("credential")
  await page.getByRole("button", { name: "Enter" }).tap()

  await expect(rows(page)).toContainText("home / credential")
  await expect(page.locator(".xterm-helper-textarea")).toBeFocused()
})

// On a touch screen, a tap on a row of the menu opens that row, as the menu reads the tap as a click on it.
test("a tap opens the menu's row it lands on", async ({ page, isMobile }) => {
  test.skip(!isMobile, "taps reach the menu on touch screens")
  await openTerminal(page)

  // The terminal's screen takes the touch, so the tap lands on the place where the row shows
  const row = (await rows(page).locator("div", { hasText: "credential" }).first().boundingBox())!
  await page.touchscreen.tap(row.x + row.width / 2, row.y + row.height / 2)

  await expect(rows(page)).toContainText("home / credential")
})

// On a wide screen with a mouse, the terminal shows no key row, as the keyboard holds every key.
test("the key row stays out of view with a keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones show the key row")
  await openTerminal(page)

  const row = page.getByRole("group", { name: "Keys" })

  await expect(row).toBeHidden()
})
