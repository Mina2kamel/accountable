// The top-down funnel (H4): an open rim, one curved slice per stage narrowing by the value that
// reaches it, a spout under Won, and labels with dotted leader lines on the right.

import { formatMoney, shortMoney } from "../../shared/lib/money";
import { COLORS, stageInfo, type Stage } from "../../shared/lib/stages";
import type { FunnelStep } from "./api";

// Darker shades of the stage colors, for the rim and spout.
const SHADE: Partial<Record<Stage, string>> = {
  new: "var(--funnel-new)",
  qualified: "var(--funnel-qualified)",
  proposal: "var(--funnel-proposal)",
  negotiation: "var(--funnel-negotiation)",
  won: "var(--funnel-won)",
};

export const FUNNEL = {
  width: 480,
  funnelWidth: 250,
  sliceHeight: 62,
  top: 18,
  maxWidth: 240,
  minWidth: 36,
};

export interface SliceGeometry {
  stage: Stage;
  value: number;
  count: number;
  topWidth: number;
  bottomWidth: number;
  path: string;
  sheen: string;
  seam: string | null;
  valueY: number;
  leader: { x1: number; x2: number; y: number };
  carried: string;
}

export interface FunnelGeometry {
  height: number;
  rim: { rx: number; ry: number; cy: number; fill: string } | null;
  slices: SliceGeometry[];
  spout: { path: string; seam: string; fill: string } | null;
}

const ry = (w: number) => w * 0.11;

/** Pure geometry, so it can be tested: widths follow value; zero or empty data still draws. */
export function funnelGeometry(data: FunnelStep[]): FunnelGeometry {
  const { funnelWidth: FW, sliceHeight: H, top: y0, maxWidth, minWidth } = FUNNEL;
  const cx = FW / 2;
  if (data.length === 0) return { height: 40, rim: null, slices: [], spout: null };
  const first = data[0].value;
  const widths = data.map((f) =>
    first > 0 ? Math.max(minWidth, (maxWidth * f.value) / first) : minWidth,
  );
  widths.push(widths[widths.length - 1] * 0.56);

  const slices = data.map((f, i): SliceGeometry => {
    const wt = widths[i];
    const wb = widths[i + 1];
    const yt = y0 + i * H;
    const yb = yt + H;
    const rt = ry(wt);
    const rb = ry(wb);
    const path = `M${cx - wt / 2},${yt} A${wt / 2},${rt} 0 0 0 ${cx + wt / 2},${yt} L${cx + wb / 2},${yb} A${wb / 2},${rb} 0 0 1 ${cx - wb / 2},${yb} Z`;
    const sheen = `M${cx - wt / 2 + 10},${yt + rt * 0.6} L${cx - wt / 4},${yt + rt * 0.95} L${cx - wb / 4},${yb + rb * 0.95} L${cx - wb / 2 + 7},${yb + rb * 0.6} Z`;
    const seam = i > 0 ? `M${cx - wt / 2},${yt} A${wt / 2},${rt} 0 0 0 ${cx + wt / 2},${yt}` : null;
    const previous = i > 0 ? data[i - 1].value : 0;
    const carried =
      i === 0
        ? "Every deal starts here"
        : `${previous > 0 ? Math.round((f.value / previous) * 100) : 0}% carried on`;
    return {
      stage: f.stage,
      value: f.value,
      count: f.count,
      topWidth: wt,
      bottomWidth: wb,
      path,
      sheen,
      seam,
      valueY: yt + H / 2 + (rt + rb) / 2 + 4,
      leader: { x1: cx + (wt + wb) / 4 + 4, x2: FW + 14, y: yt + H / 2 + 6 },
      carried,
    };
  });

  const ws = widths[widths.length - 1];
  const ys = y0 + data.length * H;
  const rs = ry(ws);
  const last = data[data.length - 1].stage;
  return {
    height: ys + 46,
    rim: {
      rx: widths[0] / 2,
      ry: ry(widths[0]),
      cy: y0,
      fill: SHADE[data[0].stage] ?? stageInfo(data[0].stage).color,
    },
    slices,
    spout: {
      path: `M${cx - ws / 2},${ys} A${ws / 2},${rs} 0 0 0 ${cx + ws / 2},${ys} L${cx + ws / 2.6},${ys + 26} A${ws / 2.6},${rs * 0.8} 0 0 1 ${cx - ws / 2.6},${ys + 26} Z`,
      seam: `M${cx - ws / 2},${ys} A${ws / 2},${rs} 0 0 0 ${cx + ws / 2},${ys}`,
      fill: SHADE[last] ?? stageInfo(last).color,
    },
  };
}

export function Funnel({ data }: { data: FunnelStep[] }) {
  const g = funnelGeometry(data);
  const { width: W, funnelWidth: FW } = FUNNEL;
  const cx = FW / 2;
  if (g.slices.length === 0) return <p className="muted">No deals in the last 6 months.</p>;
  return (
    <div className="funnel-wrap">
      <svg
        viewBox={`0 0 ${W} ${g.height}`}
        width="100%"
        role="img"
        aria-label="Sales funnel"
        style={{ display: "block", overflow: "visible" }}
      >
        {g.rim && (
          <>
            <ellipse cx={cx} cy={g.rim.cy} rx={g.rim.rx} ry={g.rim.ry} fill={g.rim.fill} />
            <ellipse
              cx={cx}
              cy={g.rim.cy + 3}
              rx={g.rim.rx * 0.82}
              ry={g.rim.ry * 0.62}
              fill="var(--funnel-hole)"
              opacity={0.35}
            />
          </>
        )}
        {g.slices.map((s) => {
          const info = stageInfo(s.stage);
          return (
            <g key={s.stage} data-stage={s.stage} data-width={Math.round(s.topWidth)}>
              <path d={s.path} fill={info.color} />
              <path d={s.sheen} fill="var(--funnel-sheen)" opacity={0.14} />
              {s.seam && (
                <path d={s.seam} fill="none" stroke="var(--funnel-seam)" strokeWidth={2.5} />
              )}
              <text
                x={cx}
                y={s.valueY}
                textAnchor="middle"
                fontSize={13}
                fontWeight={600}
                fill={info.ink}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {shortMoney(s.value)}
              </text>
              <line
                x1={s.leader.x1}
                y1={s.leader.y}
                x2={s.leader.x2}
                y2={s.leader.y}
                stroke="var(--funnel-leader)"
                strokeWidth={1.5}
                strokeDasharray="2 4"
                strokeLinecap="round"
              />
              <circle cx={FW + 16} cy={s.leader.y} r={3.5} fill={info.color} />
              <text
                x={FW + 28}
                y={s.leader.y - 9}
                fontSize={13.5}
                fontWeight={600}
                fill={COLORS.text}
              >
                {info.name}
              </text>
              <text
                x={FW + 28}
                y={s.leader.y + 7}
                fontSize={12.5}
                fontWeight={600}
                fill={COLORS.text}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {formatMoney(s.value)}
              </text>
              <text
                x={FW + 28}
                y={s.leader.y + 22}
                fontSize={11.5}
                fill={COLORS.text}
                opacity={0.6}
              >
                {s.count} {s.count === 1 ? "deal" : "deals"} · {s.carried}
              </text>
            </g>
          );
        })}
        {g.spout && (
          <>
            <path d={g.spout.path} fill={g.spout.fill} />
            <path d={g.spout.seam} fill="none" stroke="var(--funnel-seam)" strokeWidth={2.5} />
          </>
        )}
      </svg>
    </div>
  );
}
