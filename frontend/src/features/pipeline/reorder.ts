// Board order and totals, kept pure so they can be tested and used for instant updates (P3, P4).

import { toIsoDate } from "../../shared/lib/dates";
import { expectedRevenue } from "../../shared/lib/money";
import { OPEN_STAGES, STAGE_KEYS, usualProbability, type Stage } from "../../shared/lib/stages";
import type { Deal } from "../deals/api";

export type Columns = Record<Stage, number[]>;

export interface Totals {
  count: number;
  value: number;
  expected: number;
}

/** Deal ids per stage, in board order. */
export function columnsFrom(deals: Deal[]): Columns {
  const columns = Object.fromEntries(
    STAGE_KEYS.map((s) => [s, [] as number[]]),
  ) as unknown as Columns;
  const sorted = [...deals].sort((a, b) => a.position - b.position || a.id - b.id);
  for (const d of sorted) columns[d.stage].push(d.id);
  return columns;
}

/** Move a card to `index` in `stage`'s column. Indexes past the end go last. */
export function moveInColumns(
  columns: Columns,
  dealId: number,
  stage: Stage,
  index: number,
): Columns {
  const next = Object.fromEntries(
    STAGE_KEYS.map((s) => [s, columns[s].filter((id) => id !== dealId)]),
  ) as unknown as Columns;
  const target = next[stage];
  const at = Math.max(0, Math.min(index, target.length));
  next[stage] = [...target.slice(0, at), dealId, ...target.slice(at)];
  return next;
}

/** What a deal looks like after moving to `stage`, as the backend will save it (E4, E7). */
export function withStage(deal: Deal, stage: Stage, today: string = toIsoDate(new Date())): Deal {
  if (deal.stage === stage) return deal;
  const probability = usualProbability(stage);
  let closeDate = deal.close_date;
  if ((stage === "won" || stage === "lost") && (!closeDate || closeDate > today)) closeDate = today;
  const open = OPEN_STAGES.includes(stage);
  return {
    ...deal,
    stage,
    probability,
    close_date: closeDate,
    expected_revenue: expectedRevenue(deal.value, probability),
    late: open && !!closeDate && closeDate < today,
  };
}

/** The deals list after a move: stage, probability, expected revenue and positions all updated. */
export function applyMove(
  deals: Deal[],
  dealId: number,
  stage: Stage,
  index: number,
  today?: string,
): Deal[] {
  const columns = moveInColumns(columnsFrom(deals), dealId, stage, index);
  const position = new Map<number, number>();
  for (const s of STAGE_KEYS) columns[s].forEach((id, i) => position.set(id, i));
  return deals.map((d) => {
    const moved = d.id === dealId ? withStage(d, stage, today) : d;
    return { ...moved, position: position.get(d.id) ?? moved.position };
  });
}

/** Deals for each column, in order, using the given columns (which may differ from the deals' own
 *  stages while a card is being dragged). */
export function boardDeals(deals: Deal[], columns: Columns, today?: string): Record<Stage, Deal[]> {
  const byId = new Map(deals.map((d) => [d.id, d]));
  return Object.fromEntries(
    STAGE_KEYS.map((s) => [
      s,
      columns[s]
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((d) => withStage(d!, s, today)),
    ]),
  ) as Record<Stage, Deal[]>;
}

export function totals(deals: Deal[]): Totals {
  return {
    count: deals.length,
    value: deals.reduce((t, d) => t + d.value, 0),
    expected: deals.reduce((t, d) => t + d.expected_revenue, 0),
  };
}

/** The board header: value, expected revenue, count and late count of open deals (P4). */
export function openTotals(board: Record<Stage, Deal[]>): Totals & { late: number } {
  const open = OPEN_STAGES.flatMap((s) => board[s]);
  return { ...totals(open), late: open.filter((d) => d.late).length };
}

/** The stage bar: each open stage's share of open value. */
export function stageShares(
  board: Record<Stage, Deal[]>,
): { stage: Stage; value: number; share: number }[] {
  const values = OPEN_STAGES.map((s) => ({ stage: s, value: totals(board[s]).value }));
  const all = values.reduce((t, v) => t + v.value, 0);
  return values.map((v) => ({ ...v, share: all ? Math.round((v.value / all) * 100) : 0 }));
}
