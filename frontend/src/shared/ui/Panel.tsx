import type { ReactNode } from "react";

interface PanelProps {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  label?: string;
}

/** A white panel, rounded, no outline, soft shadow. */
export function Panel({ title, aside, children, className, label }: PanelProps) {
  return (
    <section className={`panel ${className ?? ""}`.trim()} aria-label={label}>
      {(title || aside) && (
        <div className="panel-head">
          {typeof title === "string" ? <h2>{title}</h2> : title}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
