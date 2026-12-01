import { Link } from "react-router";

import { formatWhen } from "../../shared/lib/dates";
import { KIND_COLORS, KIND_NAMES } from "../../shared/lib/stages";
import type { TimelineEntry } from "../activities/api";

/** The latest 10 activities and stage changes, each linking to its contact or deal (H5). */
export function RecentActivity({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) return <p className="muted">Nothing logged yet.</p>;
  return (
    <ul className="feed" aria-label="Recent activity">
      {entries.map((e) => (
        <li key={e.id} data-kind={e.kind}>
          <span
            className="pip"
            style={{ background: KIND_COLORS[e.kind] }}
            title={KIND_NAMES[e.kind]}
          />
          <div>
            <p>{e.description}</p>
            <p className="meta">
              {e.contact_id ? (
                <Link className="link" to={`/contacts/${e.contact_id}`}>
                  {e.contact_name}
                </Link>
              ) : e.deal_id ? (
                <Link className="link" to={`/deals/${e.deal_id}`}>
                  {e.deal_name}
                </Link>
              ) : (
                <span className="unlinked">No longer linked</span>
              )}{" "}
              · {formatWhen(e.occurred_at)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
