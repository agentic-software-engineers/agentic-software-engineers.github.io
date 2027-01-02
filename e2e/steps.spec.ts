import { expect, test } from "@playwright/test"

import { platformSteps } from "../lib/steps.mjs"
import { stepsPage } from "./fixtures"

// A platform's steps hold the commands written for it and for every platform, in the page's order.
test("a platform's steps hold its own commands and the shared ones", () => {
  const steps = platformSteps(stepsPage, "windows")

  expect(steps.map(({ title, commands }) => ({ title, commands }))).toEqual([
    { title: "Prepare", commands: ["example prepare --windows", "example join"] },
    { title: "Start", commands: ["example start"] },
  ])
})

// A step that asks for an administrator is marked as one, and the others run as the user.
test("a step that asks for an administrator is marked as one", () => {
  const steps = platformSteps(stepsPage, "windows")

  expect(steps.map(({ admin }) => admin)).toEqual([true, false])
})

// Another platform's steps leave out the commands written for Windows alone.
test("another platform's steps leave out the commands of the others", () => {
  const steps = platformSteps(stepsPage, "linux")

  expect(steps.map(({ commands, admin }) => ({ commands, admin }))).toEqual([
    { commands: ["example prepare --linux"], admin: false },
    { commands: ["example start"], admin: false },
  ])
})

// A page with Windows line endings gives the same steps as one with Unix line endings.
test("a page with Windows line endings gives the same steps", () => {
  const windows = stepsPage.replaceAll("\n", "\r\n")

  const steps = platformSteps(windows, "windows")

  expect(steps).toEqual(platformSteps(stepsPage, "windows"))
})

// A block that holds placeholders waits for the reader's own values, and the steps leave it out.
test("a block with placeholders stays out of the steps", () => {
  const steps = platformSteps(stepsPage, "windows")

  expect(steps.flatMap(({ commands }) => commands).filter((command) => command.includes("<"))).toEqual([])
})
