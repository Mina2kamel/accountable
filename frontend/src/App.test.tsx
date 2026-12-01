import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeDashboard, makeOrganization } from "./test/data";
import { fakeRoutes, renderApp } from "./test/render";

describe("App", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("moves between pages from the top bar, marking the current one", async () => {
    fakeRoutes({ "GET /dashboard": makeDashboard(), "GET /organizations": [makeOrganization()] });
    renderApp("/");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveClass("active");
    await userEvent.click(within(nav).getByRole("link", { name: "Organizations" }));
    expect(await screen.findByRole("heading", { name: "Organizations" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Organizations" })).toHaveClass("active");
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveClass("active");
  });

  it("says when a page doesn't exist, with a way back", async () => {
    fakeRoutes({ "GET /dashboard": makeDashboard() });
    renderApp("/nowhere");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Go to the dashboard" }));
    expect(await screen.findByTestId("open-pipeline")).toBeInTheDocument();
  });

  it("says Saving while a change is being saved, then All changes saved", async () => {
    let finish: (value: Response) => void = () => {};
    const slow = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    fakeRoutes({ "GET /dashboard": makeDashboard(), "PATCH /activities/200": () => slow });
    renderApp("/");
    expect(screen.getByText("All changes saved")).toBeInTheDocument();
    await userEvent.click(
      await screen.findByRole("checkbox", { name: 'Mark "Call back about the quote" done' }),
    );
    expect(await screen.findByText("Saving…")).toBeInTheDocument();
    finish(new Response("{}", { status: 200 }));
    await waitFor(() => expect(screen.getByText("All changes saved")).toBeInTheDocument());
  });
});
