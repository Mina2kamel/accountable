import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeLinkedDeal, makeOrganization, makeOrganizationDetail } from "../../test/data";
import { failure, fakeRoutes, renderApp, writes } from "../../test/render";

const ORGS = [
  makeOrganization(),
  makeOrganization({
    id: 3,
    name: "Globex",
    website: null,
    industry: null,
    open_value: 1000,
    contact_count: 0,
  }),
];

const location = () => screen.getByTestId("location").textContent;

describe("Organizations page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists organizations with a summary, and opens one on click (O1)", async () => {
    fakeRoutes({ "GET /organizations": ORGS, "GET /organizations/1": makeOrganizationDetail() });
    renderApp("/organizations");
    expect(
      await screen.findByText("2 organizations · $6,000 USD in open deals"),
    ).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "acme.example" });
    expect(link).toHaveAttribute("href", "https://acme.example");
    await userEvent.click(screen.getByText("Globex"));
    expect(location()).toBe("/organizations/3");
  });

  it("offers to add the first one when there are none", async () => {
    fakeRoutes({ "GET /organizations": [] });
    renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Add an organization" }));
    expect(screen.getByRole("dialog", { name: "New organization" })).toBeInTheDocument();
  });

  it("opens the form to add and to edit", async () => {
    fakeRoutes({ "GET /organizations": ORGS });
    renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: /New organization/ }));
    expect(screen.getByRole("dialog", { name: "New organization" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Edit organization" })[0]);
    expect(screen.getByRole("dialog", { name: "Edit organization" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Name/)).toHaveValue("Acme Ltd");
  });

  it("deletes one after saying what happens to linked records (D1)", async () => {
    const mock = fakeRoutes({
      "GET /organizations": ORGS,
      "GET /organizations/1/delete-impact": { contacts: 1, deals: 2 },
      "DELETE /organizations/1": null,
    });
    renderApp("/organizations");
    await userEvent.click(
      (await screen.findAllByRole("button", { name: "Delete organization" }))[0],
    );
    const dialog = screen.getByRole("alertdialog");
    expect(
      await within(dialog).findByText(
        "Its 1 contact and 2 deals will be kept, with no organization.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete organization" }));
    await waitFor(() => expect(writes(mock)).toHaveLength(1));
    expect(await screen.findByText("Organization deleted")).toBeInTheDocument();
  });
});

describe("Organization page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the details, contacts and deals, linking to each (O2)", async () => {
    fakeRoutes({ "GET /organizations/1": makeOrganizationDetail() });
    renderApp("/organizations/1");
    expect(await screen.findByRole("heading", { name: "Acme Ltd" })).toBeInTheDocument();
    expect(screen.getByText("Met at the trade fair.")).toBeInTheDocument();
    const contacts = screen.getByRole("region", { name: "Contacts" });
    expect(within(contacts).getByRole("link", { name: /Ada Lane/ })).toHaveAttribute(
      "href",
      "/contacts/2",
    );
    const deals = screen.getByRole("region", { name: "Deals" });
    expect(within(deals).getByRole("link", { name: /Shop fit-out/ })).toHaveAttribute(
      "href",
      "/deals/10",
    );
  });

  it("says what's missing when there's nothing linked", async () => {
    fakeRoutes({
      "GET /organizations/1": makeOrganizationDetail({
        industry: null,
        website: null,
        notes: null,
        contacts: [],
        deals: [],
      }),
    });
    renderApp("/organizations/1");
    expect(await screen.findByText("No contacts yet.")).toBeInTheDocument();
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
    expect(screen.getAllByText("Not given")).toHaveLength(2);
  });

  it("shows a late deal with no close date", async () => {
    fakeRoutes({
      "GET /organizations/1": makeOrganizationDetail({
        deals: [makeLinkedDeal({ close_date: null, late: true })],
      }),
    });
    renderApp("/organizations/1");
    expect(await screen.findByText("No close date")).toBeInTheDocument();
    expect(screen.getByText("Late")).toBeInTheDocument();
  });

  it("opens the forms for editing and for adding a contact or a deal", async () => {
    fakeRoutes({
      "GET /organizations/1": makeOrganizationDetail(),
      "GET /organizations": ORGS,
      "GET /contacts": [],
    });
    renderApp("/organizations/1");
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Edit organization" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "New contact" }));
    expect(screen.getByRole("dialog", { name: "New contact" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "New deal" }));
    expect(screen.getByRole("dialog", { name: "New deal" })).toBeInTheDocument();
  });

  it("goes back to the list after a delete", async () => {
    fakeRoutes({
      "GET /organizations/1": makeOrganizationDetail(),
      "GET /organizations/1/delete-impact": { contacts: 0, deals: 0 },
      "DELETE /organizations/1": null,
      "GET /organizations": [],
    });
    renderApp("/organizations/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog");
    await within(dialog).findByText("No contacts or deals are linked to it.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete organization" }));
    await waitFor(() => expect(location()).toBe("/organizations"));
  });

  it("says when the organization doesn't exist", async () => {
    fakeRoutes({ "GET /organizations/9": failure(404, "Organization not found") });
    renderApp("/organizations/9");
    expect(await screen.findByRole("alert")).toHaveTextContent("Organization not found");
  });
});
