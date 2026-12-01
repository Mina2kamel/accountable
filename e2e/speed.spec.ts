import type { Page } from "@playwright/test";

import { dialog, expect, pickUp, post, test, uid } from "./fixtures";

// Success criterion 8: every screen and action responds within a second on the test machine.
const LIMIT = 1000;

async function timed(action: () => Promise<unknown>): Promise<number> {
  const start = Date.now();
  await action();
  return Date.now() - start;
}

const SCREENS: { path: string; ready: (page: Page) => Promise<void> }[] = [
  { path: "/", ready: (p) => expect(p.getByRole("img", { name: "Sales funnel" })).toBeVisible() },
  {
    path: "/organizations",
    ready: (p) => expect(p.getByRole("table").getByText("Northwind Logistics")).toBeVisible(),
  },
  {
    path: "/contacts",
    ready: (p) => expect(p.getByRole("table").getByText("Priya Raman")).toBeVisible(),
  },
  {
    path: "/deals",
    ready: (p) => expect(p.getByRole("table").getByText("Grid monitoring licence")).toBeVisible(),
  },
  { path: "/pipeline", ready: (p) => expect(p.getByText("Grid monitoring licence")).toBeVisible() },
];

test("each screen shows its content within a second", async ({ page }) => {
  await page.goto("/"); // warm up the dev server's first compile
  await SCREENS[0].ready(page);
  for (const screen of SCREENS) {
    const ms = await timed(async () => {
      await page.goto(screen.path);
      await screen.ready(page);
    });
    expect(ms, `${screen.path} took ${ms} ms`).toBeLessThan(LIMIT);
  }
});

test("moving between screens and opening a record is quick", async ({ page }) => {
  await page.goto("/deals");
  await expect(page.getByRole("table")).toBeVisible();
  const ms = await timed(async () => {
    await page
      .getByRole("row")
      .filter({ hasText: "Grid monitoring licence" })
      .locator("td")
      .first()
      .click();
    await expect(page.getByRole("list", { name: "Timeline" })).toBeVisible();
  });
  expect(ms).toBeLessThan(LIMIT);
});

test("a save updates the screen within a second", async ({ page, request }) => {
  const person = await post(request, "/contacts", { name: uid("Speedy") });
  await page.goto(`/contacts/${person.id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await dialog(page).getByLabel("Description").fill("Quick note");
  const ms = await timed(async () => {
    await dialog(page).getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("list", { name: "Timeline" })).toContainText("Quick note");
  });
  expect(ms).toBeLessThan(LIMIT);
});

test("a drop updates the board within a second", async ({ page, request }) => {
  const deal = await post(request, "/deals", { name: uid("Fast card"), stage: "new", value: 100 });
  await page.goto("/pipeline");
  const card = page.locator(`[data-deal-id="${deal.id}"]`);
  await pickUp(page, card);
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("region", { name: "Qualified column" }).locator(`[data-deal-id="${deal.id}"]`),
  ).toBeVisible();
  const ms = await timed(async () => {
    await page.keyboard.press("Space");
    await expect(card).toContainText("25%");
    await expect(page.locator(".card.lift")).toHaveCount(0);
  });
  expect(ms).toBeLessThan(LIMIT);
});
