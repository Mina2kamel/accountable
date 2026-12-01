import {
  test as base,
  expect,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

/** Every test fails on any browser console error or page error (G7). */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
    });
    page.on("pageerror", (err) => errors.push(`page: ${err.message}`));
    await use(page);
    expect(errors, "browser console errors").toEqual([]);
  },
});

export { expect };

let counter = 0;
/** A name no other test uses, so tests don't depend on each other's data. */
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix} ${Date.now().toString(36)}${counter}`;
}

// ---------- setting up data through the API ----------

export async function post<T = { id: number; name: string }>(
  request: APIRequestContext,
  path: string,
  data: object,
) {
  const response = await request.post(`/api${path}`, { data });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()) as T;
}

export async function get<T>(request: APIRequestContext, path: string): Promise<T> {
  const response = await request.get(`/api${path}`);
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as T;
}

// ---------- page helpers ----------

/** Pick an option in one of the searchable selects. */
export async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByPlaceholder("Type to search").fill(option);
  await page
    .getByRole("option", { name: new RegExp(option) })
    .first()
    .click();
}

export function row(page: Page, text: string): Locator {
  return page.getByRole("row").filter({ hasText: text });
}

export async function search(page: Page, placeholder: string, text: string) {
  const box = page.getByRole("searchbox", { name: placeholder });
  await box.fill(text);
}

export function dialog(page: Page): Locator {
  return page.getByRole("dialog").or(page.getByRole("alertdialog"));
}

/** Pick a pipeline card up with the keyboard. dnd-kit starts listening for arrow keys on the
 *  tick after pickup; a person never presses that fast, so wait a moment as they would. */
export async function pickUp(page: Page, card: Locator) {
  await card.focus();
  await page.keyboard.press("Space");
  await expect(page.locator(".card.lift")).toBeVisible();
  await page.waitForTimeout(150);
}
