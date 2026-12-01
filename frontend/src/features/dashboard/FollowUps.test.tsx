import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { FollowUps } from "./FollowUps";
import type { FollowUp } from "./api";

function item(id: number, days: number, extra: Partial<FollowUp> = {}): FollowUp {
  return {
    id,
    kind: "call",
    description: `Task ${id}`,
    follow_up_date: "2026-11-25",
    contact_id: 1,
    contact_name: "Marcus Hale",
    deal_id: null,
    deal_name: null,
    organization_name: "Cobalt Foods",
    days,
    overdue: days < 0,
    linked: true,
    ...extra,
  };
}

const ITEMS = [
  item(1, 3, { follow_up_date: "2026-11-28" }),
  item(2, -7, { follow_up_date: "2026-11-18" }),
  item(3, 1, {
    follow_up_date: "2026-11-26",
    contact_id: null,
    contact_name: null,
    linked: false,
    organization_name: null,
  }),
  item(4, -1, {
    follow_up_date: "2026-11-24",
    contact_id: null,
    contact_name: null,
    deal_id: 5,
    deal_name: "Data platform renewal",
  }),
];

function setup() {
  const onDone = vi.fn();
  render(
    <MemoryRouter>
      <FollowUps items={ITEMS} onDone={onDone} />
    </MemoryRouter>,
  );
  return { onDone, rows: screen.getAllByRole("listitem") };
}

describe("FollowUps (H6)", () => {
  it("lists overdue first, then upcoming, soonest first", () => {
    const { rows } = setup();
    expect(rows.map((r) => r.querySelector(".task")?.textContent)).toEqual([
      "Task 2",
      "Task 4",
      "Task 3",
      "Task 1",
    ]);
  });

  it("marks overdue ones in Raspberry", () => {
    const { rows } = setup();
    expect(rows[0]).toHaveClass("over");
    expect(rows[1]).toHaveClass("over");
    expect(rows[2]).not.toHaveClass("over");
    expect(within(rows[0]).getByText("7 days overdue")).toHaveClass("over-t");
    expect(rows[0]).toHaveTextContent("18Nov");
    expect(rows[2]).toHaveTextContent("Tomorrow");
  });

  it("links to the contact or deal, or says it's no longer linked", () => {
    const { rows } = setup();
    expect(within(rows[0]).getByRole("link", { name: "Marcus Hale" })).toHaveAttribute(
      "href",
      "/contacts/1",
    );
    expect(within(rows[1]).getByRole("link", { name: "Data platform renewal" })).toHaveAttribute(
      "href",
      "/deals/5",
    );
    expect(rows[2]).toHaveTextContent("No longer linked");
  });

  it("calls mark-done from the checkbox", async () => {
    const { rows, onDone } = setup();
    await userEvent.click(within(rows[0]).getByRole("checkbox"));
    expect(onDone).toHaveBeenCalledWith(ITEMS[1]);
  });
});
