import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { parseDate, toIsoDate } from "../../shared/lib/dates";
import { formatMoney } from "../../shared/lib/money";
import { STAGE_KEYS, isOpen, type Stage } from "../../shared/lib/stages";
import { PageBand } from "../../shared/ui/PageBand";
import { SearchBox } from "../../shared/ui/SearchBox";
import { LoadState } from "../../shared/ui/ServerDown";
import { DealForm } from "../deals/DealForm";
import { useDeals, type Deal } from "../deals/api";
import { Board, useBoardDrag } from "./Board";
import { StageBar } from "./StageBar";
import { boardDeals, openTotals, stageShares } from "./reorder";

const NO_DEALS: Deal[] = [];

/** First day of the month five months back: the start of "the last 6 months". */
function sixMonthsStart(today: Date): string {
  return toIsoDate(new Date(today.getFullYear(), today.getMonth() - 5, 1));
}

export function PipelinePage() {
  const query = useDeals();
  const navigate = useNavigate();
  const deals = query.data ?? NO_DEALS;
  const drag = useBoardDrag(deals);
  const [search, setSearch] = useState("");
  const [addingAt, setAddingAt] = useState<Stage | null>(null);

  const board = useMemo(() => boardDeals(deals, drag.columns), [deals, drag.columns]);
  const head = openTotals(board);
  const shares = stageShares(board);

  // Won and Lost columns show the last 6 months only, so their count, total and cards agree with
  // their "Last 6 months" label. The search box then filters every column the same way.
  const since = sixMonthsStart(parseDate(toIsoDate(new Date())));
  const needle = search.trim().toLowerCase();
  const shown = useMemo(() => {
    const recent = (d: Deal) => isOpen(d.stage) || (!!d.close_date && d.close_date >= since);
    const match = (d: Deal) =>
      !needle ||
      [d.name, d.organization_name, d.contact_name].some((t) => t?.toLowerCase().includes(needle));
    return Object.fromEntries(
      STAGE_KEYS.map((s) => [s, board[s].filter((d) => recent(d) && match(d))]),
    ) as typeof board;
  }, [board, needle, since]);

  return (
    <>
      <PageBand short>
        <div className="band-row">
          <div>
            <h1>Pipeline</h1>
            {query.data && (
              <p className="band-sub mono" data-testid="board-totals" style={{ fontSize: 14 }}>
                <b style={{ color: "var(--band-strong)" }}>{formatMoney(head.value)}</b> open ·{" "}
                <b style={{ color: "var(--green)" }}>{formatMoney(head.expected)}</b> expected ·{" "}
                {head.count} open deals, {head.late} late
              </p>
            )}
          </div>
          <div className="band-tools">
            <SearchBox value={search} onChange={setSearch} placeholder="Search deals" />
            <button type="button" className="btn" onClick={() => setAddingAt("new")}>
              <Plus size={16} /> New deal
            </button>
          </div>
        </div>
        {query.data && <StageBar shares={shares} />}
      </PageBand>
      <main className="main flat">
        <LoadState isPending={query.isPending} error={query.error}>
          {() => (
            <Board
              board={shown}
              drag={drag}
              onAdd={setAddingAt}
              onOpen={(d) => navigate(`/deals/${d.id}`)}
            />
          )}
        </LoadState>
      </main>
      <DealForm
        open={addingAt !== null}
        onOpenChange={(o) => !o && setAddingAt(null)}
        defaults={{ stage: addingAt ?? "new" }}
      />
    </>
  );
}
