import { choose, dialog, expect, get, post, row, search, test, uid } from "./fixtures";

test("add with name, stage and value only; probability follows the stage", async ({ page }) => {
  const name = uid("Bare deal");
  await page.goto("/deals");
  await page.getByRole("button", { name: "New deal" }).click();
  const form = dialog(page);
  await form.getByLabel("Name").fill(name);
  await form.getByLabel("Stage").selectOption("qualified");
  await expect(form.getByLabel("Probability (%)")).toHaveValue("25");
  await form.getByLabel("Stage").selectOption("negotiation");
  await expect(form.getByLabel("Probability (%)")).toHaveValue("75");
  await form.getByLabel("Value (USD)").fill("12500");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);

  await search(page, "Search deals", name);
  const r = row(page, name);
  await expect(r).toContainText("Negotiation");
  await expect(r).toContainText("$12,500 USD");
  await expect(r).toContainText("75%");
  await expect(r).toContainText("$9,375 USD");

  await page.reload();
  await search(page, "Search deals", name);
  await expect(row(page, name)).toContainText("$12,500 USD");
});

test("late deals show a Late badge", async ({ page }) => {
  await page.goto("/deals");
  await expect(row(page, "Kitchen ops platform").getByText("Late", { exact: true })).toBeVisible();
  await expect(row(page, "Grid monitoring licence").getByText("Late", { exact: true })).toHaveCount(
    0,
  );
  await expect(row(page, "Warehouse sensors").getByText("Late", { exact: true })).toHaveCount(0);
});

test("the deal page shows organization, main contact and timeline; changing stage adds an entry", async ({
  page,
  request,
}) => {
  const orgs = await get<{ id: number; name: string }[]>(request, "/organizations");
  const contacts = await get<{ id: number; name: string }[]>(request, "/contacts");
  const tideway = orgs.find((o) => o.name === "Tideway Energy")!;
  const tom = contacts.find((c) => c.name === "Tom Becker")!;
  const deal = await post(request, "/deals", {
    name: uid("Stage walk"),
    stage: "proposal",
    value: 30000,
    organization_id: tideway.id,
    contact_id: tom.id,
  });
  await page.goto("/deals");
  await search(page, "Search deals", deal.name);
  await row(page, deal.name).locator("td").first().click();
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`));
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Tideway Energy" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Tom Becker" })).toBeVisible();
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();

  await page
    .getByRole("group", { name: "Stage" })
    .getByRole("button", { name: "Negotiation" })
    .click();
  const timeline = page.getByRole("list", { name: "Timeline" });
  await expect(timeline.getByRole("listitem").first()).toContainText(
    "Moved from Proposal to Negotiation",
  );
  await expect(main).toContainText("75%");
  await page.reload();
  await expect(page.getByRole("list", { name: "Timeline" })).toContainText(
    "Moved from Proposal to Negotiation",
  );
});

test("edit a deal: choose organization and its contacts are listed first", async ({
  page,
  request,
}) => {
  const deal = await post(request, "/deals", { name: uid("Edit deal"), stage: "new", value: 100 });
  await page.goto("/deals");
  await search(page, "Search deals", deal.name);
  await row(page, deal.name).getByRole("button", { name: "Edit deal" }).click();
  await choose(page, "Organization", "Cobalt Foods");
  await dialog(page).getByRole("combobox", { name: "Main contact" }).click();
  // Cobalt Foods' contacts come first; everyone else follows (Decision 7).
  const theirs = page.getByRole("group", { name: "At Cobalt Foods" }).getByRole("option");
  await expect(theirs.filter({ hasText: "Elena Ruiz" })).toBeVisible();
  for (const text of await theirs.allTextContents()) expect(text).toContain("Cobalt Foods");
  await expect(
    page
      .getByRole("group", { name: "Other contacts" })
      .getByRole("option")
      .filter({ hasText: "Priya Raman" }),
  ).toBeVisible();
  await theirs.filter({ hasText: "Marcus Hale" }).click();
  await dialog(page).getByLabel("Close date").fill("2027-03-15");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(row(page, deal.name)).toContainText("Cobalt Foods");
  await expect(row(page, deal.name)).toContainText("Marcus Hale");
  await expect(row(page, deal.name)).toContainText("15 Mar 2027");
});

test("delete a deal with the impact dialog", async ({ page, request }) => {
  const deal = await post(request, "/deals", {
    name: uid("Doomed deal"),
    stage: "new",
    value: 100,
  });
  await request.post(`/api/deals/${deal.id}/move`, { data: { stage: "qualified", index: 0 } });
  await post(request, "/activities", { kind: "call", description: "A call", deal_id: deal.id });
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog(page).getByRole("heading", { name: `Delete ${deal.name}?` })).toBeVisible();
  await expect(dialog(page)).toContainText(
    "Its 1 activity will be kept, but won't show on any timeline.",
  );
  await expect(dialog(page)).toContainText("Its 1 stage change will be deleted with it.");
  await dialog(page).getByRole("button", { name: "Delete deal" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await search(page, "Search deals", deal.name);
  await expect(page.getByText("No matches")).toBeVisible();
  await page.reload();
  await search(page, "Search deals", deal.name);
  await expect(page.getByText("No matches")).toBeVisible();
});
