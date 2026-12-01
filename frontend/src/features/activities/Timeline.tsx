import { ArrowRightLeft, Check, Mail, Pencil, Phone, Plus, StickyNote, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

import { errorMessage } from "../../shared/api/client";
import { daysBetween, dueLabel, formatDate, formatWhen, parseDate } from "../../shared/lib/dates";
import { KIND_COLORS, KIND_NAMES, type Kind } from "../../shared/lib/stages";
import { ConfirmDelete } from "../../shared/ui/ConfirmDelete";
import { EmptyState } from "../../shared/ui/EmptyState";
import { Panel } from "../../shared/ui/Panel";
import { ActivityForm } from "./ActivityForm";
import {
  useDeleteActivity,
  useUpdateActivity,
  type ActivityTarget,
  type TimelineEntry,
} from "./api";

const ICONS: Record<Kind, typeof StickyNote> = {
  note: StickyNote,
  call: Phone,
  email: Mail,
  stage_change: ArrowRightLeft,
};

const ICON_INK: Record<Kind, string> = {
  note: "#073B4C",
  call: "#073B4C",
  email: "#FFFFFF",
  stage_change: "#FFFFFF",
};

/** Newest first, by when it happened (A4). The API already sends them in this order. */
export function sortEntries(entries: TimelineEntry[]): TimelineEntry[] {
  return [...entries].sort((a, b) =>
    a.occurred_at < b.occurred_at ? 1 : a.occurred_at > b.occurred_at ? -1 : b.id - a.id,
  );
}

interface TimelineProps {
  entries: TimelineEntry[];
  /** On a contact's timeline, entries from their deals say which deal (C4). */
  context: "contact" | "deal";
  onEdit: (entry: TimelineEntry) => void;
  onDelete: (entry: TimelineEntry) => void;
  onToggleDone: (entry: TimelineEntry) => void;
  today?: Date;
}

export function Timeline({
  entries,
  context,
  onEdit,
  onDelete,
  onToggleDone,
  today = new Date(),
}: TimelineProps) {
  return (
    <ol className="timeline" aria-label="Timeline">
      {sortEntries(entries).map((entry) => {
        const Icon = ICONS[entry.kind];
        const isStage = entry.kind === "stage_change";
        const days = entry.follow_up_date ? daysBetween(today, parseDate(entry.follow_up_date)) : 0;
        const overdue = !!entry.follow_up_date && !entry.follow_up_done && days < 0;
        return (
          <li key={entry.id} className="tl-item" data-kind={entry.kind}>
            <span
              className="tl-icon"
              style={{ background: KIND_COLORS[entry.kind], color: ICON_INK[entry.kind] }}
              title={KIND_NAMES[entry.kind]}
            >
              <Icon size={16} aria-label={KIND_NAMES[entry.kind]} />
            </span>
            <div className="tl-body">
              <p className="desc">{entry.description}</p>
              <p className="tl-meta">
                <span>{formatWhen(entry.occurred_at, today)}</span>
                {context === "contact" && entry.deal_id !== null && (
                  <>
                    <span aria-hidden>·</span>
                    <span>
                      From deal{" "}
                      <Link className="link" to={`/deals/${entry.deal_id}`}>
                        {entry.deal_name}
                      </Link>
                    </span>
                  </>
                )}
              </p>
              {entry.follow_up_date && (
                <span
                  className={`fu-chip ${overdue ? "over" : ""} ${entry.follow_up_done ? "done" : ""}`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    className="check"
                    aria-checked={entry.follow_up_done}
                    aria-label={
                      entry.follow_up_done ? "Mark follow-up not done" : "Mark follow-up done"
                    }
                    onClick={() => onToggleDone(entry)}
                  >
                    {entry.follow_up_done && <Check size={12} strokeWidth={3} />}
                  </button>
                  Follow up {formatDate(entry.follow_up_date)}
                  {!entry.follow_up_done && <span>· {dueLabel(days)}</span>}
                  {entry.follow_up_done && <span>· Done</span>}
                </span>
              )}
            </div>
            {!isStage && (
              <div className="tl-actions">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Edit activity"
                  onClick={() => onEdit(entry)}
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label="Delete activity"
                  onClick={() => onDelete(entry)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

interface TimelinePanelProps {
  entries: TimelineEntry[];
  target: ActivityTarget;
  context: "contact" | "deal";
}

/** The timeline with "Log activity" at its top, and the edit and delete dialogs (A1, A2). */
export function TimelinePanel({ entries, target, context }: TimelinePanelProps) {
  const [logging, setLogging] = useState(false);
  const [editing, setEditing] = useState<TimelineEntry | undefined>();
  const [deleting, setDeleting] = useState<TimelineEntry | undefined>();
  const update = useUpdateActivity();
  const remove = useDeleteActivity();

  const toggle = (entry: TimelineEntry) =>
    update.mutate(
      { id: entry.id, body: { follow_up_done: !entry.follow_up_done } },
      { onError: (e) => toast.error(`Couldn't update the follow-up. ${errorMessage(e)}`) },
    );

  const confirmDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Activity deleted");
        setDeleting(undefined);
      },
      onError: (e) => toast.error(`Couldn't delete. ${errorMessage(e)}`),
    });
  };

  return (
    <Panel
      title="Timeline"
      label="Timeline"
      aside={
        <button type="button" className="btn small" onClick={() => setLogging(true)}>
          <Plus size={15} /> Log activity
        </button>
      }
    >
      {entries.length === 0 ? (
        <EmptyState message="Nothing logged yet." />
      ) : (
        <Timeline
          entries={entries}
          context={context}
          onEdit={setEditing}
          onDelete={setDeleting}
          onToggleDone={toggle}
        />
      )}
      <ActivityForm open={logging} onOpenChange={setLogging} target={target} />
      <ActivityForm
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(undefined)}
        target={target}
        activity={editing}
      />
      <ConfirmDelete
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        name={deleting ? `this ${KIND_NAMES[deleting.kind].toLowerCase()}` : ""}
        lines={deleting ? [`"${deleting.description}"`] : []}
        confirmLabel="Delete activity"
        onConfirm={confirmDelete}
        pending={remove.isPending}
      />
    </Panel>
  );
}
