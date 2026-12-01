import { Link } from "react-router";

import { calendarTile, dueLabel } from "../../shared/lib/dates";
import type { FollowUp } from "./api";

function Who({ item }: { item: FollowUp }) {
  if (!item.linked) return <span className="unlinked">No longer linked</span>;
  const to = item.contact_id ? `/contacts/${item.contact_id}` : `/deals/${item.deal_id}`;
  const name = item.contact_name ?? item.deal_name;
  return (
    <>
      <Link to={to}>{name}</Link>
      {item.organization_name && ` · ${item.organization_name}`}
    </>
  );
}

interface FollowUpsProps {
  items: FollowUp[];
  onDone: (item: FollowUp) => void;
}

/** Every follow-up not done: overdue first in Raspberry, then upcoming, soonest first (H6). */
export function FollowUps({ items, onDone }: FollowUpsProps) {
  const sorted = [...items].sort((a, b) => a.days - b.days || a.id - b.id);
  if (sorted.length === 0)
    return (
      <p className="muted">Nothing to follow up. Follow-ups you add to activities show here.</p>
    );
  return (
    <ul className="fu-list" aria-label="Follow-ups" style={{ listStyle: "none" }}>
      {sorted.map((item) => {
        const tile = calendarTile(item.follow_up_date);
        return (
          <li
            key={item.id}
            className={`fu ${item.overdue ? "over" : ""}`}
            data-overdue={item.overdue}
          >
            <div className="cal" aria-hidden>
              <b>{tile.day}</b>
              <span>{tile.month}</span>
            </div>
            <div>
              <p className="task">{item.description}</p>
              <p className="meta">
                <Who item={item} /> ·{" "}
                <span className={item.overdue ? "over-t" : undefined}>{dueLabel(item.days)}</span>
              </p>
            </div>
            <button
              type="button"
              role="checkbox"
              aria-checked={false}
              className="check"
              aria-label={`Mark "${item.description}" done`}
              onClick={() => onDone(item)}
            />
          </li>
        );
      })}
    </ul>
  );
}
