import { shortMoney } from "../../shared/lib/money";
import { stageInfo, type Stage } from "../../shared/lib/stages";

// Negotiation is Midnight, the band's own color, so it's lifted a shade to stay visible.
const ON_BAND = "var(--stage-bar-negotiation)";

interface StageBarProps {
  shares: { stage: Stage; value: number; share: number }[];
}

/** Open value split across New, Qualified, Proposal and Negotiation, sized by value. */
export function StageBar({ shares }: StageBarProps) {
  return (
    <div className="stage-bar" aria-label="Open value by stage" data-testid="stage-bar">
      {shares.map(({ stage, value, share }) => {
        const info = stageInfo(stage);
        return (
          <div
            key={stage}
            data-stage={stage}
            style={{
              flex: `${Math.max(value, 1)} 1 0`,
              minWidth: 120,
              background: stage === "negotiation" ? ON_BAND : info.color,
              color: info.ink,
            }}
          >
            <b>{shortMoney(value, { currency: true })}</b>
            <span>
              {info.name} · {share}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
