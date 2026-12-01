import { useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "../../shared/api/client";
import { PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { useUpdateActivity } from "../activities/api";
import { FollowUps } from "./FollowUps";
import { Funnel } from "./Funnel";
import { Greeting, HeroFigures } from "./HeroFigures";
import { RecentActivity } from "./RecentActivity";
import { MonthStrip, RevenueChart } from "./RevenueChart";
import { WinRateRing, WonLostChart } from "./WonLostChart";
import { useDashboard, type FollowUp } from "./api";

export function DashboardPage() {
  const query = useDashboard();
  const update = useUpdateActivity();
  // Hide a follow-up the moment it's ticked; the refetch after the save confirms it.
  const [done, setDone] = useState<Set<number>>(new Set());
  const data = query.data;

  const markDone = (item: FollowUp) => {
    setDone((s) => new Set(s).add(item.id));
    update.mutate(
      { id: item.id, body: { follow_up_done: true } },
      {
        onSuccess: () => toast.success("Follow-up done"),
        onError: (e) => {
          setDone((s) => {
            const next = new Set(s);
            next.delete(item.id);
            return next;
          });
          toast.error(`Couldn't mark it done. ${errorMessage(e)}`);
        },
      },
    );
  };

  const followUps = (data?.follow_ups ?? []).filter((f) => !done.has(f.id));
  const overdue = followUps.filter((f) => f.overdue).length;

  return (
    <>
      <PageBand>
        {data && (
          <div className="hero-in">
            <Greeting data={data} />
            <HeroFigures data={data} />
          </div>
        )}
        {!data && <div style={{ height: 96 }} />}
      </PageBand>
      <main className="main">
        <LoadState isPending={query.isPending} error={query.error}>
          {() =>
            data && (
              <>
                <section className="grid g-8-4">
                  <Panel
                    title={
                      <div>
                        <h2>Revenue won</h2>
                        <p className="muted">USD per month, last 6 months</p>
                      </div>
                    }
                    label="Revenue won"
                    className="panel-fill"
                  >
                    <RevenueChart months={data.months} />
                    <MonthStrip months={data.months} />
                  </Panel>
                  <Panel
                    title="Follow-ups"
                    label="Follow-ups"
                    aside={
                      <span className="muted">
                        {overdue} overdue · {followUps.length - overdue} upcoming
                      </span>
                    }
                  >
                    <FollowUps items={followUps} onDone={markDone} />
                  </Panel>
                </section>
                <section className="grid g-dash-3">
                  <Panel
                    title="Sales funnel"
                    label="Sales funnel"
                    aside={<span className="muted">USD · deals from the last 6 months</span>}
                  >
                    <Funnel data={data.funnel} />
                  </Panel>
                  <Panel
                    title="Won and lost"
                    label="Won and lost"
                    aside={
                      <span className="legend">
                        <i style={{ background: "var(--green)" }} />
                        Won
                        <i style={{ background: "var(--raspberry)" }} />
                        Lost
                      </span>
                    }
                  >
                    <WonLostChart months={data.months} />
                    <div className="winrate" data-testid="win-rate">
                      <WinRateRing rate={data.win_rate.rate} />
                      <div>
                        <p style={{ fontWeight: 600 }}>Win rate</p>
                        <p className="muted">
                          {data.win_rate.won} won, {data.win_rate.lost} lost in 6 months
                        </p>
                      </div>
                    </div>
                  </Panel>
                  <Panel title="Recent activity" label="Recent activity">
                    <RecentActivity entries={data.recent} />
                  </Panel>
                </section>
              </>
            )
          }
        </LoadState>
      </main>
    </>
  );
}
