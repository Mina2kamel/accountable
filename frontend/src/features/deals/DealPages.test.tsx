import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeDeal, makeDealDetail } from "../../test/data";
import { failure, fakeRoutes, renderApp, writes } from "../../test/render";

const DEALS = [
  makeDeal(),
  makeDeal({
    id: 11,
    name: "Website rebuild",
    stage: "new",
    value: 2000,
    late: true,
    close_date: "2026-01-01",
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
  }),
  makeDeal({ id: 12, name: "Old deal", stage: "won", value: 9000 }),
];

const location = () => screen.getByTestId("location").textContent;

describe("Deals page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists deals with a summary of the open ones (E1)", async () => {
    fakeRoutes({ "GET /deals": DEALS });
    renderApp("/deals");
    expect(await screen.findByText("2 open deals worth $7,000 USD · 1 late")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Deals" });
    expect(within(table).getAllByRole("link", { name: "Acme Ltd" })[0]).toHaveAttribute(
      "href",
      "/organizations/1",
    );
    expect(within(table).getAllByRole("link", { name: "Ada Lane" })[0]).toHaveAttribute(
      "href",
      "/contacts/2",
    );
  });

  it("opens a deal, and the forms to add, edit and delete", async () => {
    fakeRoutes({
      "GET /deals": DEALS,
      "GET /organizations": [],
      "GET /contacts": [],
      "GET /deals/11/delete-impact": { activities: 2, stage_changes: 1 },
      "GET /deals/10": makeDealDetail(),
    });
    renderApp("/deals");
    await userEvent.click(await screen.findByRole("button", { name: /New deal/ }));
    expect(screen.getByRole("dialog", { name: "New deal" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getAllByRole("button", { name: "Edit deal" })[0]);
    expect(screen.getByRole("dialog", { name: "Edit deal" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    const row = screen.getByText("Website rebuild").closest("tr")!;
    await userEvent.click(within(row).getByRole("button", { name: "Delete deal" }));
    expect(
      await screen.findByText("Its 1 stage change will be deleted with it."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByText("Shop fit-out"));
    expect(location()).toBe("/deals/10");
  });

  it("offers to add the first deal when there are none", async () => {
    fakeRoutes({ "GET /deals": [], "GET /organizations": [], "GET /contacts": [] });
    renderApp("/deals");
    await userEvent.click(await screen.findByRole("button", { name: "Add a deal" }));
    expect(screen.getByRole("dialog", { name: "New deal" })).toBeInTheDocument();
  });
});

describe("Deal page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the details and timeline (E2)", async () => {
    fakeRoutes({ "GET /deals/10": makeDealDetail() });
    renderApp("/deals/10");
    expect(await screen.findByRole("heading", { name: "Shop fit-out" })).toBeInTheDocument();
    const stage = screen.getByRole("group", { name: "Stage" });
    expect(within(stage).getByRole("button", { name: "Proposal" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getAllByRole("link", { name: "Acme Ltd" })[0]).toHaveAttribute(
      "href",
      "/organizations/1",
    );
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("Called about pricing")).toBeInTheDocument();
  });

  it("says what isn't set", async () => {
    fakeRoutes({
      "GET /deals/10": makeDealDetail({
        organization_id: null,
        organization_name: null,
        contact_id: null,
        contact_name: null,
        close_date: null,
      }),
    });
    renderApp("/deals/10");
    expect(await screen.findByText("No organization")).toBeInTheDocument();
    expect(screen.getByText("No main contact")).toBeInTheDocument();
    expect(screen.getByText("Not set")).toBeInTheDocument();
  });

  it("changes the stage from the page (E3)", async () => {
    const mock = fakeRoutes({
      "GET /deals/10": makeDealDetail(),
      "PATCH /deals/10": makeDealDetail({ stage: "negotiation" }),
    });
    renderApp("/deals/10");
    const stage = await screen.findByRole("group", { name: "Stage" });
    await userEvent.click(within(stage).getByRole("button", { name: "Proposal" }));
    expect(writes(mock)).toHaveLength(0);
    await userEvent.click(within(stage).getByRole("button", { name: "Negotiation" }));
    expect(await screen.findByText("Moved to Negotiation")).toBeInTheDocument();
    const [, init] = writes(mock)[0];
    expect(JSON.parse(String(init?.body))).toEqual({ stage: "negotiation" });
  });

  it("says when the stage change fails", async () => {
    fakeRoutes({
      "GET /deals/10": makeDealDetail(),
      "PATCH /deals/10": failure(409, "That deal changed"),
    });
    renderApp("/deals/10");
    const stage = await screen.findByRole("group", { name: "Stage" });
    await userEvent.click(within(stage).getByRole("button", { name: "Won" }));
    expect(
      await screen.findByText("Couldn't change the stage. That deal changed"),
    ).toBeInTheDocument();
  });

  it("opens the edit form, and goes back to the list after a delete (D3)", async () => {
    fakeRoutes({
      "GET /deals/10": makeDealDetail(),
      "GET /organizations": [],
      "GET /contacts": [],
      "GET /deals/10/delete-impact": { activities: 0, stage_changes: 0 },
      "DELETE /deals/10": null,
      "GET /deals": [],
    });
    renderApp("/deals/10");
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Edit deal" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog");
    await within(dialog).findByText("No activities are linked to it.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete deal" }));
    await waitFor(() => expect(location()).toBe("/deals"));
  });
});
