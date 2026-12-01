import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeDashboard } from "../../test/data";
import { failure, fakeRoutes, renderApp } from "../../test/render";
import { summaryLine } from "./HeroFigures";
import { WinRateRing } from "./WonLostChart";

describe("summaryLine", () => {
  it("says none, one or many of each", () => {
    expect(summaryLine(0, 0)).toBe(
      "No follow-ups are overdue and no deals are past their close date.",
    );
    expect(summaryLine(1, 1)).toBe("1 follow-up is overdue and 1 deal is past its close date.");
    expect(summaryLine(3, 2)).toBe(
      "3 follow-ups are overdue and 2 deals are past their close date.",
    );
  });
});

describe("WinRateRing", () => {
  it("shows a dash when nothing was won or lost", () => {
    render(<WinRateRing rate={null} />);
    expect(screen.getByRole("img", { name: "Win rate 0%" })).toHaveTextContent("–");
  });
});

describe("Dashboard page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the figures, charts, follow-ups and recent activity (H1 to H6)", async () => {
    fakeRoutes({ "GET /dashboard": makeDashboard() });
    renderApp("/");
    expect(await screen.findByTestId("open-pipeline")).toHaveTextContent("$42K");
    expect(screen.getByTestId("open-pipeline")).toHaveTextContent("7 open deals");
    expect(screen.getByTestId("won-this-month")).toHaveTextContent("1 deal");
    expect(screen.getByTestId("revenue-chart")).toBeInTheDocument();
    expect(screen.getByTestId("won-lost-chart")).toBeInTheDocument();
    expect(screen.getByTestId("win-rate")).toHaveTextContent("3 won, 2 lost in 6 months");
    expect(screen.getByText("1 overdue · 1 upcoming")).toBeInTheDocument();

    const recent = screen.getByRole("list", { name: "Recent activity" });
    expect(within(recent).getByRole("link", { name: "Ada Lane" })).toHaveAttribute(
      "href",
      "/contacts/2",
    );
    expect(within(recent).getByRole("link", { name: "Shop fit-out" })).toHaveAttribute(
      "href",
      "/deals/10",
    );
    expect(within(recent).getByText("No longer linked")).toBeInTheDocument();
  });

  it("says one open deal, and nothing logged yet", async () => {
    fakeRoutes({
      "GET /dashboard": makeDashboard({
        open_count: 1,
        won_this_month: { revenue: 0, count: 2 },
        recent: [],
      }),
    });
    renderApp("/");
    expect(await screen.findByTestId("open-pipeline")).toHaveTextContent("1 open deal");
    expect(screen.getByTestId("won-this-month")).toHaveTextContent("2 deals");
    expect(screen.getByText("Nothing logged yet.")).toBeInTheDocument();
  });

  it("hides a follow-up as soon as it's marked done", async () => {
    fakeRoutes({ "GET /dashboard": makeDashboard(), "PATCH /activities/200": {} });
    renderApp("/");
    const item = (await screen.findByText("Call back about the quote")).closest("li")!;
    await userEvent.click(within(item).getByRole("checkbox", { name: /done/i }));
    await waitFor(() =>
      expect(screen.queryByText("Call back about the quote")).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Follow-up done")).toBeInTheDocument();
  });

  it("puts a follow-up back when marking it done fails", async () => {
    fakeRoutes({
      "GET /dashboard": makeDashboard(),
      "PATCH /activities/200": failure(400, "Not allowed"),
    });
    renderApp("/");
    const item = (await screen.findByText("Call back about the quote")).closest("li")!;
    await userEvent.click(within(item).getByRole("checkbox", { name: /done/i }));
    expect(await screen.findByText("Couldn't mark it done. Not allowed")).toBeInTheDocument();
    expect(screen.getByText("Call back about the quote")).toBeInTheDocument();
  });
});
