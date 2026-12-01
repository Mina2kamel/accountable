import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { monthLabel } from "../../shared/lib/dates";
import { formatMoney, shortMoney } from "../../shared/lib/money";
import { COLORS } from "../../shared/lib/stages";
import type { Dashboard } from "./api";

// As in the mockup: money on the y axis in mono, month names in the sans face.
const AXIS = { fontSize: 11, fill: "var(--muted)", fontFamily: "var(--font-mono)" };
const MONTH_AXIS = { fontSize: 12, fill: "var(--muted-strong)", fontFamily: "var(--font-sans)" };

/** Revenue won per month for the last 6 months, this month included (H2). */
export function RevenueChart({ months }: { months: Dashboard["months"] }) {
  const data = months.map((m) => ({ ...m, label: monthLabel(m.month) }));
  const lastIndex = data.length - 1;
  return (
    <div className="chart-box chart-grow" data-testid="revenue-chart">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 760, height: 335 }}
      >
        <AreaChart data={data} margin={{ top: 24, right: 28, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.green} stopOpacity={0.28} />
              <stop offset="100%" stopColor={COLORS.green} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={MONTH_AXIS} dy={6} />
          <YAxis
            tickFormatter={(v: number) => shortMoney(v)}
            tickLine={false}
            axisLine={false}
            tick={AXIS}
            width={56}
            label={{
              value: "USD",
              angle: -90,
              position: "insideLeft",
              style: { ...AXIS, textAnchor: "middle" },
            }}
          />
          <Tooltip
            cursor={{ stroke: "var(--chart-cursor-line)" }}
            formatter={(v) => [formatMoney(Number(v)), "Revenue won"]}
            labelStyle={{ fontWeight: 600 }}
            contentStyle={{
              borderRadius: 10,
              border: 0,
              backgroundColor: "var(--float)",
              boxShadow: "var(--tooltip-shadow)",
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke={COLORS.green}
            strokeWidth={2.5}
            fill="url(#revenueFill)"
            isAnimationActive={false}
            dot={(props: { cx?: number; cy?: number; index?: number }) => (
              <circle
                key={props.index}
                cx={props.cx}
                cy={props.cy}
                r={props.index === lastIndex ? 6 : 3.5}
                fill={props.index === lastIndex ? COLORS.green : "var(--panel)"}
                stroke={COLORS.green}
                strokeWidth={2}
              />
            )}
          >
            <LabelList
              dataKey="revenue"
              content={(props) => {
                const { x, y, index, value } = props as {
                  x?: number;
                  y?: number;
                  index?: number;
                  value?: number;
                };
                if (index !== lastIndex || x === undefined || y === undefined) return null;
                return (
                  <text
                    x={Number(x) - 10}
                    y={Number(y) - 14}
                    textAnchor="end"
                    fontSize={12}
                    fontWeight={600}
                    fill={COLORS.text}
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {shortMoney(Number(value ?? 0))}
                  </text>
                );
              }}
            />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Each month's revenue and deals won, under the chart. */
export function MonthStrip({ months }: { months: Dashboard["months"] }) {
  return (
    <div className="month-strip">
      {months.map((m) => (
        <div key={m.month}>
          <b>{shortMoney(m.revenue)}</b>
          <span>
            {m.won} won · {monthLabel(m.month)}
          </span>
        </div>
      ))}
    </div>
  );
}
