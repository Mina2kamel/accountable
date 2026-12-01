import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { KeyboardEvent } from "react";

import { formatDate } from "../../shared/lib/dates";
import { formatMoney } from "../../shared/lib/money";
import { stageInfo } from "../../shared/lib/stages";
import { LateBadge } from "../../shared/ui/Badges";
import type { Deal } from "../deals/api";

/** "Harbor & Finch Legal" gives "HF"; a deal with no organization uses its own name. */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w));
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

export const cardId = (dealId: number) => `deal-${dealId}`;

interface CardBodyProps {
  deal: Deal;
}

/** What a card shows (P2): initials, name, organization, value, probability, close date, Late. */
export function CardBody({ deal }: CardBodyProps) {
  const stage = stageInfo(deal.stage);
  return (
    <>
      <div className="top">
        <span className="av" style={{ background: stage.color, color: stage.ink }} aria-hidden>
          {initials(deal.organization_name ?? deal.name)}
        </span>
        <div>
          <h3>{deal.name}</h3>
          {deal.organization_name && <p className="org">{deal.organization_name}</p>}
        </div>
      </div>
      <div className="row">
        <span className="val">{formatMoney(deal.value)}</span>
        <span className="prob">{deal.probability}%</span>
      </div>
      <div className="pbar" aria-hidden>
        <i style={{ width: `${deal.probability}%`, background: stage.color }} />
      </div>
      <div className="row">
        <span className="date">
          {deal.close_date ? `Close ${formatDate(deal.close_date)}` : "No close date"}
        </span>
        <LateBadge late={deal.late} />
      </div>
    </>
  );
}

interface DealCardProps {
  deal: Deal;
  onOpen: (deal: Deal) => void;
}

export function DealCard({ deal, onOpen }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cardId(deal.id),
  });
  const style = { transform: CSS.Translate.toString(transform), transition };
  const classes = ["card", deal.late ? "is-late" : "", isDragging ? "slot" : ""]
    .filter(Boolean)
    .join(" ");
  // dnd-kit picks the card up with Space (see Board's keyboard sensor); Enter opens it, like a click.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    listeners?.onKeyDown?.(event);
    if (event.key === "Enter" && !isDragging) onOpen(deal);
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={classes}
      data-deal-id={deal.id}
      aria-label={`${deal.name}, ${formatMoney(deal.value)}, ${deal.probability}%${deal.late ? ", late" : ""}`}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onClick={() => onOpen(deal)}
    >
      <CardBody deal={deal} />
    </div>
  );
}
