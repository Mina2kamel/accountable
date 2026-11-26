import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";

import { formatMoney } from "../../shared/lib/money";
import { isOpen, stageInfo, type Stage } from "../../shared/lib/stages";
import type { Deal } from "../deals/api";
import { DealCard, cardId } from "./DealCard";
import { totals } from "./reorder";

export const columnId = (stage: Stage) => `col-${stage}`;

interface ColumnProps {
  stage: Stage;
  deals: Deal[];
  /** Value of the column's Won or Lost deals closed in the last 6 months. */
  closedValue?: number;
  highlight: boolean;
  onAdd: (stage: Stage) => void;
  onOpen: (deal: Deal) => void;
}

export function Column({ stage, deals, closedValue, highlight, onAdd, onOpen }: ColumnProps) {
  const info = stageInfo(stage);
  const { setNodeRef } = useDroppable({ id: columnId(stage) });
  const sum = totals(deals);
  const open = isOpen(stage);
  return (
    <section className={`col ${highlight ? "over" : ""} ${open ? "" : "closed"}`} aria-label={`${info.name} column`}
      data-stage={stage}>
      <header className="ch">
        <span className="t">
          <i className="sw" style={{ background: info.color }} aria-hidden />
          {info.name}
          <span className="cnt" data-testid="column-count">{sum.count}</span>
        </span>
        <button type="button" className="plus" aria-label={`Add a deal at ${info.name}`} title={`Add a deal at ${info.name}`}
          onClick={() => onAdd(stage)}>
          <Plus size={15} />
        </button>
      </header>
      <div className="cf" data-testid="column-totals">
        <b>{formatMoney(open ? sum.value : (closedValue ?? sum.value))}</b>
        {open ? `${formatMoney(sum.expected)} expected` : "Last 6 months"}
      </div>
      <SortableContext id={columnId(stage)} items={deals.map((d) => cardId(d.id))} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="cards">
          {deals.map((d) => (
            <DealCard key={d.id} deal={d} onOpen={onOpen} />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}
