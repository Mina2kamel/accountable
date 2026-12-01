import { expect, get, pickUp, post, test, uid } from "./fixtures";

interface Dashboard {
  open_value: number;
  open_count: number;
  expected_revenue: number;
  won_this_month: { revenue: number; count: number };
  win_rate: { rate: number | null; won: number; lost: number };
  follow_ups: unknown[];
  recent: { description: string }[];
}

const full = (n: number) => `$${n.toLocaleString("en-US")} USD`;

test("every part is present and matches the API's figures", async ({ page }) => {
  await page.goto("/");
  const data = await get<Dashboard>(page.request, "/dashboard");
  await expect(page.getByTestId("open-pipeline").locator(".num")).toHaveAttribute(
    "title",
    full(data.open_value),
  );
  await expect(page.getByTestId("open-pipeline")).toContainText(`${data.open_count} open deals`);
  await expect(page.getByTestId("expected-revenue").locator(".num")).toHaveAttribute(
    "title",
    full(data.expected_revenue),
  );
  await expect(page.getByTestId("won-this-month").locator(".num")).toHaveAttribute(
    "title",
    full(data.won_this_month.revenue),
  );

  await expect(page.getByTestId("revenue-chart").locator(".recharts-area-curve")).toBeVisible();
  await expect(
    page.getByTestId("won-lost-chart").locator(".recharts-bar-rectangle").first(),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Sales funnel" })).toBeVisible();
  await expect(page.getByRole("img", { name: `Win rate ${data.win_rate.rate}%` })).toBeVisible();
  await expect(page.getByTestId("win-rate")).toContainText(
    `${data.win_rate.won} won, ${data.win_rate.lost} lost in 6 months`,
  );
  await expect(page.getByRole("list", { name: "Follow-ups" }).getByRole("listitem")).toHaveCount(
    data.follow_ups.length,
  );
  await expect(
    page.getByRole("list", { name: "Recent activity" }).getByRole("listitem"),
  ).toHaveCount(data.recent.length);
  await expect(
    page.getByRole("list", { name: "Recent activity" }).getByRole("listitem").first(),
  ).toContainText(data.recent[0].description);
});

test("marking a deal Won changes revenue won, deals won and recent activity", async ({
  page,
  request,
}) => {
  const deal = await post(request, "/deals", {
    name: uid("Closing deal"),
    stage: "negotiation",
    value: 7777,
  });
  await page.goto("/");
  const before = await get<Dashboard>(request, "/dashboard");
  await expect(page.getByTestId("won-this-month").locator(".num")).toHaveAttribute(
    "title",
    full(before.won_this_month.revenue),
  );

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("group", { name: "Stage" }).getByRole("button", { name: "Won" }).click();
  await expect(page.getByRole("list", { name: "Timeline" })).toContainText(
    "Moved from Negotiation to Won",
  );

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  const won = page.getByTestId("won-this-month");
  await expect(won.locator(".num")).toHaveAttribute(
    "title",
    full(before.won_this_month.revenue + 7777),
  );
  const count = before.won_this_month.count + 1;
  await expect(won).toContainText(`${count} ${count === 1 ? "deal" : "deals"}`);
  await expect(page.getByTestId("open-pipeline").locator(".num")).toHaveAttribute(
    "title",
    full(before.open_value - 7777),
  );
  const first = page.getByRole("list", { name: "Recent activity" }).getByRole("listitem").first();
  await expect(first).toContainText("Moved from Negotiation to Won");
  await expect(first.getByRole("link", { name: deal.name })).toBeVisible();
});

test("a stage change from the pipeline appears in recent activity", async ({ page, request }) => {
  const deal = await post(request, "/deals", {
    name: uid("Board mover"),
    stage: "qualified",
    value: 500,
  });
  await page.goto("/pipeline");
  const cardEl = page.locator(`[data-deal-id="${deal.id}"]`);
  await pickUp(page, cardEl);
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("region", { name: "Proposal column" }).locator(`[data-deal-id="${deal.id}"]`),
  ).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator(".card.lift")).toHaveCount(0);
  await expect
    .poll(async () => (await get<{ stage: string }>(request, `/deals/${deal.id}`)).stage)
    .toBe("proposal");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  const first = page.getByRole("list", { name: "Recent activity" }).getByRole("listitem").first();
  await expect(first).toContainText("Moved from Qualified to Proposal");
  await expect(first).toContainText(deal.name);
});
