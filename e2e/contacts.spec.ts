import { choose, dialog, expect, get, post, row, search, test, uid } from "./fixtures";

/** Click the status label, as a person would. */
async function pickStatus(page: import("@playwright/test").Page, status: string) {
  await dialog(page)
    .locator(".segmented label")
    .filter({ hasText: new RegExp(`^${status}$`) })
    .click();
}

async function filterCount(page: import("@playwright/test").Page, name: string): Promise<number> {
  const text = await page
    .getByRole("group", { name: "Filter by status" })
    .getByRole("button", { name: new RegExp(`^${name}`) })
    .locator(".count")
    .textContent();
  return Number(text);
}

test("add a lead, a qualified contact and a customer; filter by status with counts", async ({
  page,
}) => {
  await page.goto("/contacts");
  await expect(page.getByRole("table", { name: "Contacts" })).toBeVisible();
  const before = {
    All: await filterCount(page, "All"),
    Lead: await filterCount(page, "Lead"),
    Qualified: await filterCount(page, "Qualified"),
    Customer: await filterCount(page, "Customer"),
  };
  const tag = uid("Filtertest");
  const people = [
    { name: `${tag} Lena`, status: "Lead" },
    { name: `${tag} Quinn`, status: "Qualified" },
    { name: `${tag} Cass`, status: "Customer" },
  ];
  for (const p of people) {
    await page.getByRole("button", { name: "New contact" }).click();
    await dialog(page).getByLabel("Name").fill(p.name);
    await dialog(page).getByLabel("Email").fill("person@example.com");
    await choose(page, "Organization", "Cobalt Foods");
    await pickStatus(page, p.status);
    await dialog(page).getByRole("button", { name: "Save" }).click();
    await expect(dialog(page)).toHaveCount(0);
  }
  await expect.poll(() => filterCount(page, "All")).toBe(before.All + 3);
  expect(await filterCount(page, "Lead")).toBe(before.Lead + 1);
  expect(await filterCount(page, "Qualified")).toBe(before.Qualified + 1);
  expect(await filterCount(page, "Customer")).toBe(before.Customer + 1);

  // The filter combines with the search box.
  await search(page, "Search contacts", tag);
  await expect(page.getByRole("row")).toHaveCount(4);
  await page.getByRole("button", { name: /^Qualified/ }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(row(page, `${tag} Quinn`)).toContainText("Cobalt Foods");
  await page.getByRole("button", { name: /^Customer/ }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(row(page, `${tag} Cass`)).toBeVisible();

  await page.reload();
  await search(page, "Search contacts", tag);
  await page.getByRole("button", { name: /^All/ }).click();
  await expect(page.getByRole("row")).toHaveCount(4);
});

test("search, sort and edit a contact", async ({ page, request }) => {
  const person = await post(request, "/contacts", { name: uid("Editable Eve"), status: "lead" });
  await page.goto("/contacts");
  await search(page, "Search contacts", person.name.toLowerCase());
  await row(page, person.name).getByRole("button", { name: "Edit contact" }).click();
  await dialog(page).getByLabel("Job title").fill("Buyer");
  await pickStatus(page, "Customer");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(row(page, person.name)).toContainText("Buyer");
  await expect(row(page, person.name)).toContainText("Customer");

  await search(page, "Search contacts", "");
  await page.getByRole("button", { name: /^Name/ }).click();
  const names = await page.locator("tbody tr td:first-child").allTextContents();
  expect(names).toEqual(
    [...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })),
  );
  await page.getByRole("button", { name: /^Name/ }).click();
  expect(await page.locator("tbody tr td:first-child").allTextContents()).toEqual(
    [...names].reverse(),
  );
});

test("the contact page shows organization, deals and timeline", async ({ page }) => {
  const contacts = await get<{ id: number; name: string }[]>(page.request, "/contacts");
  const priya = contacts.find((c) => c.name === "Priya Raman")!;
  await page.goto("/contacts");
  await row(page, "Priya Raman").getByText("Chief Data Officer").click();
  await expect(page).toHaveURL(new RegExp(`/contacts/${priya.id}$`));
  await expect(page.getByRole("heading", { level: 1, name: "Priya Raman" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Sable Analytics" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Deals" })).toContainText("Data platform renewal");
  const timeline = page.getByRole("list", { name: "Timeline" });
  await expect(timeline).toContainText("Agreed renewal terms");
  await expect(timeline).toContainText("From deal Data platform renewal");
});

test("deleting a contact keeps their deals with no main contact", async ({ page, request }) => {
  const person = await post(request, "/contacts", { name: uid("Leaving Lou") });
  const deal = await post(request, "/deals", {
    name: uid("Lou's deal"),
    stage: "new",
    value: 500,
    contact_id: person.id,
  });
  await post(request, "/activities", {
    kind: "note",
    description: "A note about Lou",
    contact_id: person.id,
  });
  await page.goto(`/contacts/${person.id}`);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog(page)).toContainText("Their 1 deal will be kept, with no main contact.");
  await expect(dialog(page)).toContainText(
    "Their 1 activity will be kept, but won't show on any timeline.",
  );
  await dialog(page).getByRole("button", { name: "Delete contact" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await search(page, "Search contacts", person.name);
  await expect(page.getByText("No matches")).toBeVisible();

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByText("No main contact")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No main contact")).toBeVisible();
});
