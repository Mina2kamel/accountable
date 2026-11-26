import type { ReactNode } from "react";

/** Says what's missing and offers the add button: "No deals yet." + "Add a deal". */
export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <p>{message}</p>
      {action}
    </div>
  );
}
