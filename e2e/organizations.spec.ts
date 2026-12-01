import { dialog, expect, post, row, search, test, uid } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/organizations");
  await expect(page.getByRole("table", { name: "Organizations" })).toBeVisible();
});

test("add with a name only, then find it by searching", async ({ page }) => {
  const name = uid("Quill Paper");
  await page.getByRole("button", { name: "New organization" }).click();
  await dialog(page).getByLabel("Name").fill(name);
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByText("Organization saved")).toBeVisible();

  await search(page, "Search organizations", name.toUpperCase());
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(row(page, name)).toBeVisible();

  await page.reload();
  await search(page, "Search organizations", name);
  await expect(row(page, name)).toBeVisible();
});

test("a required name is checked before saving", async ({ page }) => {
  await page.getByRole("button", { name: "New organization" }).click();
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page).getByText("Enter the organization's name")).toBeVisible();
});

test("sort by a column both ways", async ({ page }) => {
  const firstCells = () =>
    page.getByRole("table").locator("tbody tr td:first-child").allTextContents();
  await page.getByRole("button", { name: /^Name/ }).click();
  const up = await firstCells();
  expect(up).toEqual([...up].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
  await page.getByRole("button", { name: /^Name/ }).click();
  expect(await firstCells()).toEqual([...up].reverse());

  await page.getByRole("button", { name: /^Open value/ }).click();
  const values = (
    await page.getByRole("table").locator("tbody tr td:nth-child(6)").allTextContents()
  ).map((t) => Number(t.replace(/[^0-9]/g, "")));
  expect(values).toEqual([...values].sort((a, b) => a - b));
});

test("edit from the row, and the change survives a reload", async ({ page, request }) => {
  const org = await post(request, "/organizations", { name: uid("Edit Me Ltd") });
  await page.reload();
  await search(page, "Search organizations", org.name);
  await row(page, org.name).getByRole("button", { name: "Edit organization" }).click();
  await dialog(page).getByLabel("Industry").fill("Shipping");
  await dialog(page).getByLabel("Website").fill("editme.example");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(row(page, org.name)).toContainText("Shipping");
  await expect(row(page, org.name).getByRole("link", { name: "editme.example" })).toHaveAttribute(
    "href",
    "https://editme.example",
  );
  await page.reload();
  await search(page, "Search organizations", org.name);
  await expect(row(page, org.name)).toContainText("Shipping");
});

test("the organization page shows its contacts and deals, and adds a contact", async ({
  page,
  request,
}) => {
  const org = await post(request, "/organizations", {
    name: uid("Page Org"),
    industry: "Retail",
    notes: "Likes email",
  });
  await post(request, "/contacts", { name: uid("Pat"), organization_id: org.id });
  await post(request, "/deals", {
    name: uid("Page deal"),
    stage: "proposal",
    value: 12000,
    organization_id: org.id,
  });
  await page.goto(`/organizations/${org.id}`);
  await expect(page.getByRole("heading", { level: 1, name: org.name })).toBeVisible();
  await expect(page.getByText("Likes email")).toBeVisible();
  await expect(page.getByRole("region", { name: "Contacts" }).getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Deals" })).toContainText("$12,000 USD");

  const newcomer = uid("Newcomer");
  await page.getByRole("button", { name: "New contact" }).click();
  await expect(dialog(page).getByRole("combobox", { name: "Organization" })).toHaveText(org.name);
  await dialog(page).getByLabel("Name").fill(newcomer);
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("region", { name: "Contacts" })).toContainText(newcomer);
});

test("delete asks first, and keeps its contacts and deals with no organization", async ({
  page,
  request,
}) => {
  const org = await post(request, "/organizations", { name: uid("Doomed Co") });
  const person = await post(request, "/contacts", {
    name: uid("Kept Person"),
    organization_id: org.id,
  });
  const deal = await post(request, "/deals", {
    name: uid("Kept Deal"),
    stage: "new",
    value: 100,
    organization_id: org.id,
  });
  await page.reload();
  await search(page, "Search organizations", org.name);
  await row(page, org.name).getByRole("button", { name: "Delete organization" }).click();
  await expect(dialog(page).getByRole("heading", { name: `Delete ${org.name}?` })).toBeVisible();
  await expect(dialog(page)).toContainText(
    "Its 1 contact and 1 deal will be kept, with no organization.",
  );
  await dialog(page).getByRole("button", { name: "Delete organization" }).click();
  await expect(page.getByText("No matches")).toBeVisible();

  await page.goto(`/contacts/${person.id}`);
  await expect(page.getByRole("heading", { level: 1, name: person.name })).toBeVisible();
  await expect(page.getByText("No organization")).toBeVisible();
  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("heading", { level: 1, name: deal.name })).toBeVisible();
  await expect(page.getByText("No organization")).toBeVisible();
});
