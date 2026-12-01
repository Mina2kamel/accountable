import type { Deal } from "../deals/api";
import {
  applyMove,
  boardDeals,
  columnsFrom,
  moveInColumns,
  openTotals,
  stageShares,
  totals,
} from "./reorder";

const TODAY = "2026-11-25";

function deal(
  id: number,
  stage: Deal["stage"],
  position: number,
  value: number,
  probability: number,
  extra: Partial<Deal> = {},
): Deal {
  return {
    id,
    name: `D${id}`,
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    stage,
    value,
    probability,
    close_date: null,
    position,
    expected_revenue: Math.round((value * probability) / 100),
    late: false,
    ...extra,
  };
}

// Proposal: 1, 2, 3, 4. Negotiation: 5, 6.
const DEALS = [
  deal(1, "proposal", 0, 1000, 50),
  deal(2, "proposal", 1, 2000, 50),
  deal(3, "proposal", 2, 3000, 50),
  deal(4, "proposal", 3, 4000, 50),
  deal(5, "negotiation", 0, 10000, 75),
  deal(6, "negotiation", 1, 20000, 75, { close_date: "2026-11-01", late: true }),
  deal(7, "won", 0, 5000, 100),
];

describe("reorder", () => {
  it("groups deals by stage in position order", () => {
    const shuffled = [...DEALS].reverse();
    const cols = columnsFrom(shuffled);
    expect(cols.proposal).toEqual([1, 2, 3, 4]);
    expect(cols.negotiation).toEqual([5, 6]);
    expect(cols.new).toEqual([]);
  });

  it("reorders within a column, up and down", () => {
    const cols = columnsFrom(DEALS);
    expect(moveInColumns(cols, 1, "proposal", 2).proposal).toEqual([2, 3, 1, 4]);
    expect(moveInColumns(cols, 4, "proposal", 0).proposal).toEqual([4, 1, 2, 3]);
  });

  it("moves across columns to an exact index, and past the end goes last", () => {
    const cols = columnsFrom(DEALS);
    const middle = moveInColumns(cols, 2, "negotiation", 1);
    expect(middle.negotiation).toEqual([5, 2, 6]);
    expect(middle.proposal).toEqual([1, 3, 4]);
    expect(moveInColumns(cols, 2, "negotiation", 0).negotiation).toEqual([2, 5, 6]);
    expect(moveInColumns(cols, 2, "negotiation", 99).negotiation).toEqual([5, 6, 2]);
  });

  it("updates stage, probability, expected revenue and positions after a move", () => {
    const after = applyMove(DEALS, 2, "negotiation", 1, TODAY);
    const moved = after.find((d) => d.id === 2)!;
    expect(moved.stage).toBe("negotiation");
    expect(moved.probability).toBe(75);
    expect(moved.expected_revenue).toBe(1500);
    expect(moved.position).toBe(1);
    expect(after.find((d) => d.id === 6)!.position).toBe(2);
    expect(after.find((d) => d.id === 3)!.position).toBe(1);
  });

  it("sets the close date to today when a deal is won", () => {
    const after = applyMove(DEALS, 6, "won", 0, TODAY);
    const won = after.find((d) => d.id === 6)!;
    expect(won.close_date).toBe("2026-11-01"); // a past close date is kept
    expect(won.late).toBe(false);
    const other = applyMove(DEALS, 5, "won", 0, TODAY).find((d) => d.id === 5)!;
    expect(other.close_date).toBe(TODAY);
  });

  it("works out board and column totals after a move (P4)", () => {
    const before = boardDeals(DEALS, columnsFrom(DEALS), TODAY);
    expect(openTotals(before)).toEqual({ count: 6, value: 40000, expected: 5000 + 22500, late: 1 });
    expect(totals(before.proposal)).toEqual({ count: 4, value: 10000, expected: 5000 });

    // While dragging deal 4 into Negotiation, the board already counts it there at 75%.
    const dragging = moveInColumns(columnsFrom(DEALS), 4, "negotiation", 0);
    const during = boardDeals(DEALS, dragging, TODAY);
    expect(totals(during.proposal)).toEqual({ count: 3, value: 6000, expected: 3000 });
    expect(totals(during.negotiation)).toEqual({ count: 3, value: 34000, expected: 25500 });
    expect(openTotals(during).expected).toBe(28500);

    // Moving to Won takes it out of the open totals.
    const won = boardDeals(DEALS, moveInColumns(columnsFrom(DEALS), 5, "won", 0), TODAY);
    expect(openTotals(won)).toEqual({ count: 5, value: 30000, expected: 5000 + 15000, late: 1 });
  });

  it("splits open value across the stage bar", () => {
    const board = boardDeals(DEALS, columnsFrom(DEALS), TODAY);
    expect(stageShares(board)).toEqual([
      { stage: "new", value: 0, share: 0 },
      { stage: "qualified", value: 0, share: 0 },
      { stage: "proposal", value: 10000, share: 25 },
      { stage: "negotiation", value: 30000, share: 75 },
    ]);
  });
});
