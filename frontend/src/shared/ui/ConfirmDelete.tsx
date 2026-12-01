import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "../api/client";

interface ConfirmDeleteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The record's name, as in "Delete Acme Ltd?" */
  name: string;
  /** What happens to linked records; undefined while the counts load. */
  lines: string[] | undefined;
  /** "Delete organization" */
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
}

/** Asks before deleting, naming the record and saying what happens to linked records (T4). */
export function ConfirmDelete({
  open,
  onOpenChange,
  name,
  lines,
  confirmLabel,
  onConfirm,
  pending,
}: ConfirmDeleteProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog small" role="alertdialog">
          <Dialog.Title className="dialog-title">Delete {name}?</Dialog.Title>
          <Dialog.Description className="dialog-text">This can't be undone.</Dialog.Description>
          {lines === undefined ? (
            <p className="loading">Checking linked records…</p>
          ) : (
            <ul className="impact">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <div className="dialog-actions">
            <Dialog.Close asChild>
              <button type="button" className="btn btn-quiet">
                Cancel
              </button>
            </Dialog.Close>
            <button
              type="button"
              className="btn btn-danger"
              disabled={pending || lines === undefined}
              onClick={onConfirm}
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface DeleteRecordProps<I> {
  /** The record to delete; the dialog is open while this is set. */
  target: { id: number; name: string } | undefined;
  onClose: () => void;
  /** "organization", "contact" or "deal". */
  noun: string;
  fetchImpact: (id: number) => Promise<I>;
  describe: (impact: I) => string[];
  remove: (id: number) => Promise<unknown>;
  onDeleted?: () => void;
}

/** Fetches the delete-impact counts, asks, deletes, and says so in a toast. */
export function DeleteRecord<I>({
  target,
  onClose,
  noun,
  fetchImpact,
  describe,
  remove,
  onDeleted,
}: DeleteRecordProps<I>) {
  const impact = useQuery({
    queryKey: ["delete-impact", noun, target?.id],
    queryFn: () => fetchImpact(target!.id),
    enabled: !!target,
    gcTime: 0,
    staleTime: 0,
  });
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    if (!target) return;
    setPending(true);
    try {
      await remove(target.id);
      toast.success(`${noun[0].toUpperCase()}${noun.slice(1)} deleted`);
      onClose();
      onDeleted?.();
    } catch (error) {
      toast.error(`Couldn't delete. ${errorMessage(error)}`);
    } finally {
      setPending(false);
    }
  };

  return (
    <ConfirmDelete
      open={!!target}
      onOpenChange={(open) => !open && onClose()}
      name={target?.name ?? ""}
      lines={impact.data ? describe(impact.data) : undefined}
      confirmLabel={`Delete ${noun}`}
      onConfirm={confirm}
      pending={pending}
    />
  );
}

export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The wording for each kind of record (D1 to D3). */
export const impactLines = {
  organization({ contacts, deals }: { contacts: number; deals: number }): string[] {
    if (contacts === 0 && deals === 0) return ["No contacts or deals are linked to it."];
    const parts = [contacts && count(contacts, "contact"), deals && count(deals, "deal")].filter(
      Boolean,
    );
    return [`Its ${parts.join(" and ")} will be kept, with no organization.`];
  },
  contact({ deals, activities }: { deals: number; activities: number }): string[] {
    const lines: string[] = [];
    if (deals) lines.push(`Their ${count(deals, "deal")} will be kept, with no main contact.`);
    if (activities) {
      lines.push(
        `Their ${count(activities, "activity", "activities")} will be kept, but won't show on any timeline.`,
      );
    }
    return lines.length ? lines : ["No deals or activities are linked to them."];
  },
  deal({ activities, stage_changes }: { activities: number; stage_changes: number }): string[] {
    const lines: string[] = [];
    if (activities) {
      lines.push(
        `Its ${count(activities, "activity", "activities")} will be kept, but won't show on any timeline.`,
      );
    }
    if (stage_changes)
      lines.push(`Its ${count(stage_changes, "stage change")} will be deleted with it.`);
    return lines.length ? lines : ["No activities are linked to it."];
  },
};
