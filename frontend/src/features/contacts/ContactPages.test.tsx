import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeContact, makeContactDetail, makeEntry } from "../../test/data";
import { fakeRoutes, renderApp, writes } from "../../test/render";

const CONTACTS = [
  makeContact(),
  makeContact({
    id: 3,
    name: "Bo Reyes",
    status: "customer",
    organization_id: null,
    organization_name: null,
  }),
  makeContact({ id: 4, name: "Cy Moss", status: "customer" }),
];

const location = () => screen.getByTestId("location").textContent;

describe("Contacts page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists contacts with a summary and links to their organization (C1)", async () => {
    fakeRoutes({ "GET /contacts": CONTACTS, "GET /organizations/1": null });
    renderApp("/contacts");
    expect(await screen.findByText("3 contacts · 1 leads · 2 customers")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Contacts" });
    await userEvent.click(within(table).getAllByRole("link", { name: "Acme Ltd" })[0]);
    expect(location()).toBe("/organizations/1");
  });

  it("filters by status, with a count on each choice, and keeps it in the address (C2)", async () => {
    fakeRoutes({ "GET /contacts": CONTACTS });
    renderApp("/contacts");
    const filter = await screen.findByRole("group", { name: "Filter by status" });
    await userEvent.click(within(filter).getByRole("button", { name: /Customer/ }));
    expect(location()).toBe("/contacts?status=customer");
    expect(screen.queryByText("Ada Lane")).not.toBeInTheDocument();
    expect(screen.getByText("Bo Reyes")).toBeInTheDocument();

    await userEvent.click(within(filter).getByRole("button", { name: /Qualified/ }));
    expect(screen.getByText("No contacts with this status.")).toBeInTheDocument();

    await userEvent.click(within(filter).getByRole("button", { name: /All/ }));
    expect(location()).toBe("/contacts");
    expect(screen.getByText("Ada Lane")).toBeInTheDocument();
  });

  it("opens a contact, and the forms to add, edit and delete", async () => {
    fakeRoutes({
      "GET /contacts": CONTACTS,
      "GET /organizations": [],
      "GET /contacts/3/delete-impact": { deals: 0, activities: 0 },
      "GET /contacts/2": makeContactDetail(),
    });
    renderApp("/contacts");
    await userEvent.click(await screen.findByRole("button", { name: /New contact/ }));
    expect(screen.getByRole("dialog", { name: "New contact" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getAllByRole("button", { name: "Edit contact" })[0]);
    expect(screen.getByRole("dialog", { name: "Edit contact" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getAllByRole("button", { name: "Delete contact" })[1]);
    expect(
      await screen.findByText("No deals or activities are linked to them."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByText("Ada Lane"));
    expect(location()).toBe("/contacts/2");
  });

  it("offers to add the first contact when there are none", async () => {
    fakeRoutes({ "GET /contacts": [], "GET /organizations": [] });
    renderApp("/contacts");
    await userEvent.click(await screen.findByRole("button", { name: "Add a contact" }));
    expect(screen.getByRole("dialog", { name: "New contact" })).toBeInTheDocument();
  });
});

describe("Contact page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the details, deals and timeline (C3)", async () => {
    fakeRoutes({ "GET /contacts/2": makeContactDetail() });
    renderApp("/contacts/2");
    expect(await screen.findByRole("heading", { name: "Ada Lane" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ada@acme.example" })).toHaveAttribute(
      "href",
      "mailto:ada@acme.example",
    );
    expect(screen.getByText("555 0100")).toBeInTheDocument();
    const deals = screen.getByRole("region", { name: "Deals" });
    expect(within(deals).getByText("Shop fit-out")).toBeInTheDocument();
    expect(screen.getByText("Called about pricing")).toBeInTheDocument();
  });

  it("says what isn't given", async () => {
    fakeRoutes({
      "GET /contacts/2": makeContactDetail({
        organization_id: null,
        organization_name: null,
        job_title: null,
        email: null,
        phone: null,
        deals: [],
        timeline: [],
      }),
    });
    renderApp("/contacts/2");
    expect(await screen.findByText("No organization")).toBeInTheDocument();
    expect(screen.getAllByText("Not given")).toHaveLength(3);
    expect(screen.getByText("Not the main contact on any deal.")).toBeInTheDocument();
    expect(screen.getByText("Nothing logged yet.")).toBeInTheDocument();
  });

  it("opens the forms to edit and to add a deal", async () => {
    fakeRoutes({
      "GET /contacts/2": makeContactDetail(),
      "GET /organizations": [],
      "GET /contacts": [],
    });
    renderApp("/contacts/2");
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Edit contact" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "New deal" }));
    expect(screen.getByRole("dialog", { name: "New deal" })).toBeInTheDocument();
  });

  it("goes back to the list after a delete (D2)", async () => {
    const mock = fakeRoutes({
      "GET /contacts/2": makeContactDetail(),
      "GET /contacts/2/delete-impact": { deals: 1, activities: 2 },
      "DELETE /contacts/2": null,
      "GET /contacts": [],
    });
    renderApp("/contacts/2");
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog");
    expect(
      await within(dialog).findByText("Their 1 deal will be kept, with no main contact."),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete contact" }));
    await waitFor(() => expect(location()).toBe("/contacts"));
    expect(writes(mock)).toHaveLength(1);
  });

  it("logs, edits and deletes activities on the timeline (A1, A2)", async () => {
    const saved = makeEntry({ id: 300, description: "Sent the brochure", kind: "email" });
    const mock = fakeRoutes({
      "GET /contacts/2": makeContactDetail(),
      "POST /activities": saved,
      "PATCH /activities/100": saved,
      "DELETE /activities/100": null,
    });
    renderApp("/contacts/2");

    await userEvent.click(await screen.findByRole("button", { name: "Log activity" }));
    const log = screen.getByRole("dialog", { name: "Log activity" });
    expect(within(log).getByLabelText(/Description/)).toHaveFocus();
    await userEvent.click(within(log).getByLabelText("Email"));
    await userEvent.type(within(log).getByLabelText(/Description/), "Sent the brochure");
    await userEvent.click(within(log).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes(mock)).toHaveLength(1));
    const [, init] = writes(mock)[0];
    expect(JSON.parse(String(init?.body))).toMatchObject({
      kind: "email",
      description: "Sent the brochure",
      contact_id: 2,
    });

    await userEvent.click(screen.getByRole("button", { name: "Edit activity" }));
    const edit = screen.getByRole("dialog", { name: "Edit activity" });
    expect(within(edit).getByLabelText(/Description/)).toHaveValue("Called about pricing");
    await userEvent.click(within(edit).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes(mock)).toHaveLength(2));

    await userEvent.click(screen.getByRole("button", { name: "Delete activity" }));
    const confirm = screen.getByRole("alertdialog");
    expect(within(confirm).getByText('"Called about pricing"')).toBeInTheDocument();
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete activity" }));
    expect(await screen.findByText("Activity deleted")).toBeInTheDocument();
  });

  it("needs a description before logging an activity", async () => {
    const mock = fakeRoutes({ "GET /contacts/2": makeContactDetail() });
    renderApp("/contacts/2");
    await userEvent.click(await screen.findByRole("button", { name: "Log activity" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Say what happened or what needs doing")).toBeInTheDocument();
    expect(writes(mock)).toHaveLength(0);
  });

  it("marks a follow-up done, and says so when that fails", async () => {
    const withFollowUp = makeContactDetail({
      timeline: [makeEntry({ follow_up_date: "2026-11-30" })],
    });
    const mock = fakeRoutes({ "GET /contacts/2": withFollowUp });
    renderApp("/contacts/2");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Mark follow-up done" }));
    expect(await screen.findByText(/Couldn't update the follow-up/)).toBeInTheDocument();
    const [, init] = writes(mock)[0];
    expect(JSON.parse(String(init?.body))).toEqual({ follow_up_done: true });
  });

  it("says when deleting an activity fails", async () => {
    fakeRoutes({ "GET /contacts/2": makeContactDetail() });
    renderApp("/contacts/2");
    await userEvent.click(await screen.findByRole("button", { name: "Delete activity" }));
    const confirm = screen.getByRole("alertdialog");
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete activity" }));
    expect(await screen.findByText(/Couldn't delete/)).toBeInTheDocument();
  });
});
