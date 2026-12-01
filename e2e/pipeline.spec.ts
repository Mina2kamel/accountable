import type { Locator, Page } from "@playwright/test";

import { dialog, expect, get, pickUp, post, row, search, test, uid } from "./fixtures";

interface ApiDeal {
  id: number;
  name: string;
  stage: string;
  probability: number;
  position: number;
}

const column = (page: Page, stage: string) => page.getByRole("region", { name: `${stage} column` });
const card = (page: Page, id: number) => page.locator(`[data-deal-id="${id}"]`);

async function ids(page: Page, stage: string): Promise<number[]> {
  return (await column(page, stage)
    .locator("[data-deal-id]")
    .evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-deal-id"))))) as number[];
}

/** Only the given deals, in the order the column shows them. */
async function orderOf(page: Page, stage: string, mine: number[]): Promise<number[]> {
  return (await ids(page, stage)).filter((id) => mine.includes(id));
}

/** Drag with a real mouse, in small steps, as a person would. */
async function drag(page: Page, source: Locator, to: { x: number; y: number }) {
  const box = (await source.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y + 12, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 25 });
  await page.mouse.move(to.x, to.y + 2, { steps: 2 });
  await page.mouse.up();
}

/** The point on the gap between two cards. */
async function between(upper: Locator, lower: Locator) {
  const a = (await upper.boundingBox())!;
  const b = (await lower.boundingBox())!;
  return { x: a.x + a.width / 2, y: (a.y + a.height + b.y) / 2 };
}

async function above(target: Locator) {
  const b = (await target.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + 6 };
}

async function below(target: Locator) {
  const b = (await target.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height - 6 };
}

const money = (text: string | null) =>
  Number((text ?? "").match(/\$([\d,]+) USD/)![1].replace(/,/g, ""));

test.describe("pipeline", () => {
  let a: ApiDeal, x: ApiDeal, y: ApiDeal, z: ApiDeal;

  test.beforeEach(async ({ request, page }) => {
    const tag = uid("Pipe");
    // Created last goes to the top: Proposal shows X, Y, Z above the sample deals.
    z = await post<ApiDeal>(request, "/deals", {
      name: `${tag} Z`,
      stage: "proposal",
      value: 3000,
    });
    y = await post<ApiDeal>(request, "/deals", {
      name: `${tag} Y`,
      stage: "proposal",
      value: 2000,
    });
    x = await post<ApiDeal>(request, "/deals", {
      name: `${tag} X`,
      stage: "proposal",
      value: 1000,
    });
    a = await post<ApiDeal>(request, "/deals", { name: `${tag} A`, stage: "new", value: 10000 });
    await page.goto("/pipeline");
    await expect(card(page, a.id)).toBeVisible();
  });

  test("drag a card between two cards in another column: it lands exactly there, totals change at once", async ({
    page,
  }) => {
    const totals = page.getByTestId("board-totals");
    const before = await totals.textContent();
    const proposalTotals = column(page, "Proposal").getByTestId("column-totals");
    const proposalBefore = money(await proposalTotals.textContent());

    // Hold the server's reply back, to prove the screen changes before it answers (G6).
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route("**/api/deals/*/move", async (route) => {
      await held;
      await route.continue();
    });

    await drag(page, card(page, a.id), await between(card(page, x.id), card(page, y.id)));

    await expect
      .poll(() => orderOf(page, "Proposal", [a.id, x.id, y.id, z.id]), { timeout: 1000 })
      .toEqual([x.id, a.id, y.id, z.id]);
    await expect(card(page, a.id)).toContainText("50%", { timeout: 1000 });
    await expect(totals).not.toHaveText(before!, { timeout: 1000 });
    expect(money(await proposalTotals.textContent())).toBe(proposalBefore + 10000);
    const saved = page.waitForResponse("**/api/deals/*/move");
    release();
    expect((await saved).ok()).toBeTruthy();

    await page.reload();
    await expect(card(page, a.id)).toBeVisible();
    expect(await orderOf(page, "Proposal", [a.id, x.id, y.id, z.id])).toEqual([
      x.id,
      a.id,
      y.id,
      z.id,
    ]);
    await expect(card(page, a.id)).toContainText("50%");

    // The deals table shows the new stage and probability.
    await page.goto("/deals");
    await search(page, "Search deals", a.name);
    await expect(row(page, a.name)).toContainText("Proposal");
    await expect(row(page, a.name)).toContainText("50%");
  });

  test("drag within a column, higher and lower; the order stays after reload", async ({ page }) => {
    const mine = [x.id, y.id, z.id];
    await drag(page, card(page, z.id), await above(card(page, x.id)));
    await expect.poll(() => orderOf(page, "Proposal", mine)).toEqual([z.id, x.id, y.id]);

    await drag(page, card(page, z.id), await below(card(page, y.id)));
    await expect.poll(() => orderOf(page, "Proposal", mine)).toEqual([x.id, y.id, z.id]);

    await drag(page, card(page, x.id), await below(card(page, y.id)));
    await expect.poll(() => orderOf(page, "Proposal", mine)).toEqual([y.id, x.id, z.id]);

    await page.reload();
    await expect(card(page, x.id)).toBeVisible();
    expect(await orderOf(page, "Proposal", mine)).toEqual([y.id, x.id, z.id]);
    const deals = await get<ApiDeal[]>(page.request, "/deals");
    const positions = deals
      .filter((d) => d.stage === "proposal")
      .map((d) => d.position)
      .sort((p, q) => p - q);
    expect(positions).toEqual(positions.map((_, i) => i));
  });

  test("move a card with the keyboard", async ({ page }) => {
    const lifted = page.locator(".card.lift");
    await pickUp(page, card(page, y.id));
    await page.keyboard.press("ArrowRight");
    await expect(column(page, "Negotiation").locator(`[data-deal-id="${y.id}"]`)).toBeVisible();
    await page.keyboard.press("Space");
    await expect(lifted).toHaveCount(0);
    await expect
      .poll(
        async () =>
          (await get<ApiDeal[]>(page.request, "/deals")).find((d) => d.id === y.id)!.stage,
      )
      .toBe("negotiation");
    await expect(card(page, y.id)).toContainText("75%");

    // Up within the column.
    await pickUp(page, card(page, z.id));
    await page.keyboard.press("ArrowUp");
    // Wait to see it move above X before dropping, as a person would.
    await expect
      .poll(
        async () =>
          (await card(page, z.id).boundingBox())!.y < (await card(page, x.id).boundingBox())!.y,
      )
      .toBe(true);
    await page.keyboard.press("Space");
    await expect(lifted).toHaveCount(0);
    await expect.poll(() => orderOf(page, "Proposal", [x.id, z.id])).toEqual([z.id, x.id]);
    await page.reload();
    await expect(card(page, z.id)).toBeVisible();
    expect(await orderOf(page, "Proposal", [x.id, z.id])).toEqual([z.id, x.id]);
  });

  test("add a deal with a column's + and see it at the top at that stage", async ({ page }) => {
    const name = uid("Plus deal");
    await page.getByRole("button", { name: "Add a deal at Qualified" }).click();
    await expect(dialog(page).getByLabel("Stage")).toHaveValue("qualified");
    await expect(dialog(page).getByLabel("Probability (%)")).toHaveValue("25");
    await dialog(page).getByLabel("Name").fill(name);
    await dialog(page).getByLabel("Value (USD)").fill("4200");
    await dialog(page).getByRole("button", { name: "Save" }).click();
    await expect(column(page, "Qualified").locator("[data-deal-id]").first()).toContainText(name);
    await page.reload();
    await expect(column(page, "Qualified").locator("[data-deal-id]").first()).toContainText(name);
  });

  test("late cards stand out", async ({ page }) => {
    const late = page.locator(".card").filter({ hasText: "Kitchen ops platform" });
    await expect(late).toHaveClass(/is-late/);
    await expect(late.getByText("Late", { exact: true })).toBeVisible();
    await expect(card(page, x.id)).not.toHaveClass(/is-late/);
  });

  test("clicking a card opens the deal", async ({ page }) => {
    await card(page, x.id).click();
    await expect(page).toHaveURL(new RegExp(`/deals/${x.id}$`));
    await expect(page.getByRole("heading", { level: 1, name: x.name })).toBeVisible();
  });
});
