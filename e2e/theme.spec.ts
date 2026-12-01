import { dialog, expect, test, uid, type Page } from "./fixtures";

// Computed colors as Chrome reports them.
const LIGHT_PAGE = "rgb(240, 244, 245)"; // #F0F4F5
const DARK_PAGE = "rgb(4, 35, 46)"; // #04232E
const BLACK = "rgb(0, 0, 0)";
const SEA_MIST = "rgb(205, 216, 219)"; // #CDD8DB

const html = (page: Page) => page.locator("html");
const toggle = (page: Page) => page.getByRole("button", { name: /^Switch to (dark|light) mode$/ });
const background = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);

/** Reload with the app's own code held back, so only index.html runs: what the first paint sees. */
async function reloadBeforeTheAppDraws(page: Page) {
  await page.route("**/src/main.tsx", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.reload();
  await expect(page.locator("#root")).toBeEmpty();
  const seen = {
    theme: await html(page).getAttribute("data-theme"),
    page: await background(page, "body"),
  };
  await page.unroute("**/src/main.tsx");
  return seen;
}

test("dark mode: switch, remembered after a reload, every page follows, then back to light", async ({
  page,
}) => {
  // 1. A fresh visit opens in light mode.
  await page.goto("/");
  await expect(page.locator(".greet")).toBeVisible();
  await expect(html(page)).not.toHaveAttribute("data-theme");
  expect(await background(page, "body")).toBe(LIGHT_PAGE);
  await expect(toggle(page)).toHaveAccessibleName("Switch to dark mode");

  // 2. Clicking switches at once.
  await toggle(page).click();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  expect(await background(page, "body")).toBe(DARK_PAGE);
  expect(await background(page, ".panel")).toBe(BLACK);
  await expect(page.locator("body")).toHaveCSS("color", SEA_MIST);
  await expect(toggle(page)).toHaveAccessibleName("Switch to light mode");

  // 3. Still dark after a reload, before the app has drawn (no flash of light)...
  expect(await reloadBeforeTheAppDraws(page)).toEqual({ theme: "dark", page: DARK_PAGE });
  // ...and on every main page once it has.
  for (const [path, ready] of [
    ["/", ".greet"],
    ["/organizations", "table"],
    ["/contacts", "table"],
    ["/deals", "table"],
    ["/pipeline", ".board"],
  ]) {
    await page.goto(path);
    await expect(page.locator(ready).first()).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    expect(await background(page, "body"), path).toBe(DARK_PAGE);
    await expect(toggle(page)).toHaveAccessibleName("Switch to light mode");
  }

  // 4. A dialog and a toast are dark too.
  await page.goto("/deals");
  await page.getByRole("button", { name: "New deal" }).click();
  const form = dialog(page);
  await expect(form).toHaveCSS("background-color", BLACK);
  await form.getByLabel("Name").fill(uid("Dark deal"));
  await form.getByLabel("Value (USD)").fill("1000");
  await form.getByRole("button", { name: "Save" }).click();
  const toast = page.locator("[data-sonner-toast]").filter({ hasText: "Deal saved" });
  await expect(toast).toHaveCSS("background-color", BLACK);
  await expect(toast).toHaveCSS("color", SEA_MIST);

  // 5. Back to light, and still light after a reload.
  await toggle(page).click();
  await expect(html(page)).not.toHaveAttribute("data-theme");
  expect(await background(page, "body")).toBe(LIGHT_PAGE);
  expect(await reloadBeforeTheAppDraws(page)).toEqual({ theme: null, page: LIGHT_PAGE });
  await page.reload();
  await expect(toggle(page)).toHaveAccessibleName("Switch to dark mode");
  expect(await background(page, ".panel")).toBe("rgb(255, 255, 255)");
});
