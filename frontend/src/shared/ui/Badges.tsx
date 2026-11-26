import { stageInfo, statusInfo, type Stage, type Status } from "../lib/stages";

/** A filled pill in the stage's color (Decision 8). */
export function StageBadge({ stage }: { stage: Stage }) {
  const info = stageInfo(stage);
  return (
    <span className="pill" style={{ background: info.color, color: info.ink }}>
      {info.name}
    </span>
  );
}

/** Lead in Cerulean, Qualified in Marigold, Customer in Sea Green. */
export function StatusBadge({ status }: { status: Status }) {
  const info = statusInfo(status);
  return (
    <span className="pill" style={{ background: info.color, color: info.ink }}>
      {info.name}
    </span>
  );
}

/** The Raspberry "Late" badge, shown only for a late deal (E2). */
export function LateBadge({ late }: { late: boolean }) {
  if (!late) return null;
  return <span className="late-badge">Late</span>;
}
