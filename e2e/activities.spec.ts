import type { Page } from "@playwright/test";

import { dialog, expect, post, test, uid } from "./fixtures";

async function log(
  page: Page,
  kind: "Note" | "Call" | "Email",
  description: string,
  when?: string,
  followUp?: string,
) {
  await page.getByRole("button", { name: "Log activity" }).click();
  const form = dialog(page);
  await form
    .locator(".segmented label")
    .filter({ hasText: new RegExp(`^${kind}$`) })
    .click();
  await form.getByLabel("Description").fill(description);
  if (when) await form.getByLabel("When it happened").fill(when);
  if (followUp) await form.getByLabel("Follow-up date").fill(followUp);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);
}

const timelineTexts = (page: Page) =>
  page.getByRole("list", { name: "Timeline" }).locator(".desc").allTextContents();

test("log a note, call and email on a contact and a deal, newest first; deal entries reach the main contact", async ({
  page,
  request,
}) => {
  const person = await post(request, "/contacts", { name: uid("Timeline Tess") });
  const deal = await post(request, "/deals", {
    name: uid("Tess deal"),
    stage: "new",
    value: 1000,
    contact_id: person.id,
  });

  await page.goto(`/contacts/${person.id}`);
  await log(page, "Note", "Old note", "2026-01-10T09:00");
  await log(page, "Call", "Newer call", "2026-02-10T09:00");
  await log(page, "Email", "Middle email", "2026-01-20T09:00");
  expect(await timelineTexts(page)).toEqual(["Newer call", "Middle email", "Old note"]);

  await page.goto(`/deals/${deal.id}`);
  await log(page, "Email", "Deal email", "2026-03-01T10:00");
  await log(page, "Note", "Deal note", "2026-03-02T10:00");
  await log(page, "Call", "Deal call", "2026-02-28T10:00");
  expect(await timelineTexts(page)).toEqual(["Deal note", "Deal email", "Deal call"]);

  await page.goto(`/contacts/${person.id}`);
  expect(await timelineTexts(page)).toEqual([
    "Deal note",
    "Deal email",
    "Deal call",
    "Newer call",
    "Middle email",
    "Old note",
  ]);
  await expect(
    page.getByRole("list", { name: "Timeline" }).getByRole("listitem").first(),
  ).toContainText(`From deal ${deal.name}`);
});

test("edit and delete an activity", async ({ page, request }) => {
  const person = await post(request, "/contacts", { name: uid("Edit Ed") });
  await post(request, "/activities", {
    kind: "note",
    description: "First draft",
    contact_id: person.id,
  });
  await page.goto(`/contacts/${person.id}`);
  const item = page.getByRole("list", { name: "Timeline" }).getByRole("listitem").first();
  await item.getByRole("button", { name: "Edit activity" }).click();
  await dialog(page).getByLabel("Description").fill("Second draft");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(item).toContainText("Second draft");

  await item.getByRole("button", { name: "Delete activity" }).click();
  await expect(dialog(page)).toContainText('"Second draft"');
  await dialog(page).getByRole("button", { name: "Delete activity" }).click();
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();
});

test("a follow-up shows on the dashboard until it's marked done", async ({ page, request }) => {
  const person = await post(request, "/contacts", { name: uid("Follow Fay") });
  const task = uid("Send the contract");
  await page.goto(`/contacts/${person.id}`);
  const soon = new Date(Date.now() + 2 * 86_400_000);
  const iso = `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, "0")}-${String(soon.getDate()).padStart(2, "0")}`;
  await log(page, "Call", task, undefined, iso);
  await expect(page.getByRole("list", { name: "Timeline" })).toContainText("In 2 days");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  const followUps = page.getByRole("list", { name: "Follow-ups" });
  const item = followUps.getByRole("listitem").filter({ hasText: task });
  await expect(item).toContainText(person.name);
  await expect(item).toContainText("In 2 days");
  await item.getByRole("checkbox").click();
  await expect(item).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Follow-ups" }).getByRole("listitem").filter({ hasText: task }),
  ).toHaveCount(0);

  // And it shows as done on the timeline, where it can be undone.
  await page.goto(`/contacts/${person.id}`);
  const entry = page.getByRole("list", { name: "Timeline" }).getByRole("listitem").first();
  await expect(entry.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  await entry.getByRole("checkbox").click();
  await expect(entry.getByRole("checkbox")).toHaveAttribute("aria-checked", "false");
});
