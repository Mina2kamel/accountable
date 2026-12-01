import { formatLongDay, monthLabel } from "../../shared/lib/dates";
import { shortMoney } from "../../shared/lib/money";
import type { Dashboard } from "./api";

/** "3 follow-ups are overdue and 3 deals are past their close date." */
export function summaryLine(overdue: number, late: number): string {
  const first =
    overdue === 0
      ? "No follow-ups are overdue"
      : overdue === 1
        ? "1 follow-up is overdue"
        : `${overdue} follow-ups are overdue`;
  const second =
    late === 0
      ? "no deals are past their close date"
      : late === 1
        ? "1 deal is past its close date"
        : `${late} deals are past their close date`;
  return `${first} and ${second}.`;
}

export function Greeting({ data }: { data: Dashboard }) {
  return (
    <div>
      <p className="greet">{formatLongDay(data.today)}</p>
      <p className="band-sub">{summaryLine(data.overdue_follow_up_count, data.late_count)}</p>
    </div>
  );
}

/** Open pipeline, expected revenue and revenue won this month (H1). */
export function HeroFigures({ data }: { data: Dashboard }) {
  const won = data.won_this_month;
  const last = data.won_last_month;
  const figures = [
    {
      id: "open-pipeline",
      label: "Open pipeline",
      value: data.open_value,
      green: false,
      note: `${data.open_count} open ${data.open_count === 1 ? "deal" : "deals"}`,
    },
    {
      id: "expected-revenue",
      label: "Expected revenue",
      value: data.expected_revenue,
      green: true,
      note: "Value × probability",
    },
    {
      id: "won-this-month",
      label: "Won this month",
      value: won.revenue,
      green: false,
      note: `${won.count} ${won.count === 1 ? "deal" : "deals"} · ${shortMoney(last.revenue, { currency: true })} in ${monthLabel(last.month)}`,
    },
  ];
  return (
    <div className="hero-figs">
      {figures.map((f) => (
        <div key={f.id} data-testid={f.id}>
          <p className="lab">{f.label}</p>
          <p
            className={`num ${f.green ? "green" : ""}`}
            title={`$${f.value.toLocaleString("en-US")} USD`}
          >
            {shortMoney(f.value)}
            <small>USD</small>
          </p>
          <p className="note">{f.note}</p>
        </div>
      ))}
    </div>
  );
}
