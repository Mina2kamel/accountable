import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { monthLabel } from "../../shared/lib/dates";
import { COLORS } from "../../shared/lib/stages";
import type { Dashboard } from "./api";

// As in the mockup: money on the y axis in mono, month names in the sans face.
const AXIS = { fontSize: 11, fill: "var(--muted)", fontFamily: "var(--font-mono)" };
const MONTH_AXIS = { fontSize: 12, fill: "var(--muted-strong)", fontFamily: "var(--font-sans)" };

/** Deals won and lost per month for the last 6 months (H3). */
export function WonLostChart({ months }: { months: Dashboard["months"] }) {
  const data = months.map((m) => ({ ...m, label: monthLabel(m.month) }));
  return (
    <div className="chart-box" style={{ height: 200 }} data-testid="won-lost-chart">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 340, height: 200 }}
      >
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barGap={3}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={MONTH_AXIS} dy={4} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} />
          <Tooltip
            cursor={{ fill: "var(--chart-cursor)", stroke: "var(--chart-cursor-line)" }}
            contentStyle={{
              borderRadius: 10,
              border: 0,
              backgroundColor: "var(--float)",
              boxShadow: "var(--tooltip-shadow)",
            }}
          />
          <Bar
            dataKey="won"
            name="Won"
            fill={COLORS.green}
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
          <Bar
            dataKey="lost"
            name="Lost"
            fill={COLORS.raspberry}
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Win rate as a ring. */
export function WinRateRing({ rate }: { rate: number | null }) {
  const size = 54;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const share = (rate ?? 0) / 100;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Win rate ${rate ?? 0}%`}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--ring-track)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={COLORS.green}
        strokeWidth={stroke}
        strokeDasharray={`${c * share} ${c}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        fontSize={11.5}
        fontWeight={600}
        fill={COLORS.text}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {rate === null ? "–" : `${rate}%`}
      </text>
    </svg>
  );
}
