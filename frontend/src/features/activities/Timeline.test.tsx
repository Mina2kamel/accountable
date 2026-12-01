import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { Timeline } from "./Timeline";
import type { TimelineEntry } from "./api";

const TODAY = new Date(2026, 10, 25, 15, 0);

function entry(id: number, extra: Partial<TimelineEntry>): TimelineEntry {
  return {
    id,
    kind: "note",
    description: `Entry ${id}`,
    occurred_at: "2026-11-20T09:00:00",
    follow_up_date: null,
    follow_up_done: false,
    contact_id: 1,
    contact_name: "Ada",
    deal_id: null,
    deal_name: null,
    from_stage: null,
    to_stage: null,
    linked: true,
    ...extra,
  };
}

const ENTRIES = [
  entry(1, { description: "Oldest note", occurred_at: "2026-11-01T09:00:00" }),
  entry(2, {
    kind: "stage_change",
    description: "Moved from Proposal to Negotiation",
    occurred_at: "2026-11-25T10:42:00",
    contact_id: null,
    contact_name: null,
    deal_id: 9,
    deal_name: "Shop fit-out",
    from_stage: "proposal",
    to_stage: "negotiation",
  }),
  entry(3, {
    kind: "call",
    description: "Called about pricing",
    occurred_at: "2026-11-24T16:30:00",
    follow_up_date: "2026-11-18",
  }),
  entry(4, {
    kind: "email",
    description: "Sent quote",
    occurred_at: "2026-11-23T14:20:00",
    contact_id: null,
    contact_name: null,
    deal_id: 9,
    deal_name: "Shop fit-out",
    follow_up_date: "2026-11-28",
    follow_up_done: true,
  }),
];

function setup(context: "contact" | "deal" = "contact") {
  const handlers = { onEdit: vi.fn(), onDelete: vi.fn(), onToggleDone: vi.fn() };
  render(
    <MemoryRouter>
      <Timeline entries={ENTRIES} context={context} today={TODAY} {...handlers} />
    </MemoryRouter>,
  );
  const items = screen.getAllByRole("listitem");
  return { ...handlers, items };
}

describe("Timeline (A4, C4)", () => {
  it("is newest first", () => {
    const { items } = setup();
    expect(items.map((i) => i.querySelector(".desc")?.textContent)).toEqual([
      "Moved from Proposal to Negotiation",
      "Called about pricing",
      "Sent quote",
      "Oldest note",
    ]);
    expect(items[0]).toHaveTextContent("Today, 10:42");
    expect(items[1]).toHaveTextContent("Yesterday, 16:30");
  });

  it("has an icon per type", () => {
    const { items } = setup();
    expect(within(items[0]).getByLabelText("Stage change")).toBeInTheDocument();
    expect(within(items[1]).getByLabelText("Call")).toBeInTheDocument();
    expect(within(items[2]).getByLabelText("Email")).toBeInTheDocument();
    expect(within(items[3]).getByLabelText("Note")).toBeInTheDocument();
  });

  it("shows follow-up dates and whether they're done", async () => {
    const { items, onToggleDone } = setup();
    expect(items[1]).toHaveTextContent("Follow up 18 Nov 2026");
    expect(items[1]).toHaveTextContent("7 days overdue");
    expect(within(items[1]).getByRole("checkbox")).toHaveAttribute("aria-checked", "false");
    expect(items[2]).toHaveTextContent("Done");
    expect(within(items[2]).getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(within(items[1]).getByRole("checkbox"));
    expect(onToggleDone).toHaveBeenCalledWith(ENTRIES[2]);
  });

  it("offers no edit or delete on stage changes (Decision 5)", async () => {
    const { items, onEdit, onDelete } = setup();
    expect(
      within(items[0]).queryByRole("button", { name: "Edit activity" }),
    ).not.toBeInTheDocument();
    expect(
      within(items[0]).queryByRole("button", { name: "Delete activity" }),
    ).not.toBeInTheDocument();
    await userEvent.click(within(items[3]).getByRole("button", { name: "Edit activity" }));
    await userEvent.click(within(items[3]).getByRole("button", { name: "Delete activity" }));
    expect(onEdit).toHaveBeenCalledWith(ENTRIES[0]);
    expect(onDelete).toHaveBeenCalledWith(ENTRIES[0]);
  });

  it("labels entries from a deal on a contact timeline (C4)", () => {
    const { items } = setup("contact");
    expect(items[0]).toHaveTextContent("From deal Shop fit-out");
    expect(within(items[0]).getByRole("link", { name: "Shop fit-out" })).toHaveAttribute(
      "href",
      "/deals/9",
    );
    expect(items[1]).not.toHaveTextContent("From deal");
  });

  it("doesn't repeat the deal on its own timeline", () => {
    const { items } = setup("deal");
    expect(items[0]).not.toHaveTextContent("From deal");
  });
});
