import { expect, test } from "./fixtures";

test("the app opens on the dashboard with sample data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Dashboard", exact: true })).toHaveClass(/active/);
  await expect(page.locator(".greet")).toHaveText(/^\w+day, \d{1,2} \w+$/);
  await expect(page.getByTestId("open-pipeline")).toContainText("USD");
  await expect(
    page.getByRole("region", { name: "Follow-ups" }).getByRole("listitem").first(),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Sales funnel" })).toBeVisible();
});

const SCREENS = [
  {
    link: "Organizations",
    url: /\/organizations$/,
    table: "Organizations",
    sample: "Northwind Logistics",
  },
  { link: "Contacts", url: /\/contacts$/, table: "Contacts", sample: "Priya Raman" },
  { link: "Deals", url: /\/deals$/, table: "Deals", sample: "Grid monitoring licence" },
];

test("every top-bar link opens its screen with data", async ({ page }) => {
  await page.goto("/");
  for (const screen of SCREENS) {
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: screen.link })
      .click();
    await expect(page).toHaveURL(screen.url);
    await expect(page.getByRole("heading", { level: 1, name: screen.link })).toBeVisible();
    await expect(page.getByRole("table", { name: screen.table })).toContainText(screen.sample);
  }
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Pipeline" })
    .click();
  await expect(page).toHaveURL(/\/pipeline$/);
  await expect(page.getByRole("region", { name: "Negotiation column" })).toContainText(
    "Grid monitoring licence",
  );
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".greet")).toBeVisible();
});
