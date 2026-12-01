import { DollarSign, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { errorMessage } from "../../shared/api/client";
import { formatDate } from "../../shared/lib/dates";
import { STAGES, type Stage } from "../../shared/lib/stages";
import { LateBadge, StageBadge } from "../../shared/ui/Badges";
import { impactLines, DeleteRecord } from "../../shared/ui/ConfirmDelete";
import { Money } from "../../shared/ui/Money";
import { PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { TimelinePanel } from "../activities/Timeline";
import { DealForm } from "./DealForm";
import { dealImpact, useDeal, useDeleteDeal, useUpdateDeal } from "./api";

export function DealPage() {
  const id = Number(useParams().id);
  const query = useDeal(id);
  const navigate = useNavigate();
  const remove = useDeleteDeal();
  const update = useUpdateDeal();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deal = query.data;

  // E3: change the stage from the page. The backend applies E4, E6 and E7.
  const changeStage = (stage: Stage) => {
    if (!deal || stage === deal.stage) return;
    update.mutate(
      { id: deal.id, body: { stage } },
      {
        onSuccess: () => toast.success(`Moved to ${STAGES.find((s) => s.key === stage)!.name}`),
        onError: (e) => toast.error(`Couldn't change the stage. ${errorMessage(e)}`),
      },
    );
  };

  return (
    <>
      <PageBand>
        <div className="record-head">
          <div>
            <p className="kicker">
              <DollarSign size={14} /> <Link to="/deals">Deals</Link>
            </p>
            <h1>{deal?.name ?? " "}</h1>
            {deal && (
              <div className="record-facts">
                <span className="fact" style={{ color: "var(--band-strong)" }}>
                  <Money value={deal.value} />
                </span>
                {deal.organization_id && (
                  <>
                    <span className="sep">·</span>
                    <span className="fact">
                      <Link to={`/organizations/${deal.organization_id}`}>
                        {deal.organization_name}
                      </Link>
                    </span>
                  </>
                )}
                {deal.contact_id && (
                  <>
                    <span className="sep">·</span>
                    <span className="fact">
                      <Link to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</Link>
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
          {deal && (
            <div className="band-tools">
              <button type="button" className="btn btn-quiet" onClick={() => setEditing(true)}>
                <Pencil size={15} /> Edit
              </button>
              <button type="button" className="btn btn-danger" onClick={() => setDeleting(true)}>
                <Trash2 size={15} /> Delete
              </button>
            </div>
          )}
        </div>
        {deal && (
          <div className="stage-picker" role="group" aria-label="Stage" style={{ marginTop: 18 }}>
            {STAGES.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={deal.stage === s.key}
                disabled={update.isPending}
                style={deal.stage === s.key ? { background: s.color, color: s.ink } : undefined}
                onClick={() => changeStage(s.key)}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </PageBand>
      <main className="main">
        <LoadState isPending={query.isPending} error={query.error}>
          {() =>
            deal && (
              <div className="grid g-record">
                <Panel title="Details">
                  <dl className="details">
                    <dt>Organization</dt>
                    <dd>
                      {deal.organization_id ? (
                        <Link className="link" to={`/organizations/${deal.organization_id}`}>
                          {deal.organization_name}
                        </Link>
                      ) : (
                        "No organization"
                      )}
                    </dd>
                    <dt>Main contact</dt>
                    <dd>
                      {deal.contact_id ? (
                        <Link className="link" to={`/contacts/${deal.contact_id}`}>
                          {deal.contact_name}
                        </Link>
                      ) : (
                        "No main contact"
                      )}
                    </dd>
                    <dt>Stage</dt>
                    <dd>
                      <StageBadge stage={deal.stage} />
                    </dd>
                    <dt>Value</dt>
                    <dd>
                      <Money value={deal.value} />
                    </dd>
                    <dt>Probability</dt>
                    <dd className="mono">{deal.probability}%</dd>
                    <dt>Expected revenue</dt>
                    <dd>
                      <Money value={deal.expected_revenue} className="green-ink" />
                    </dd>
                    <dt>Close date</dt>
                    <dd>
                      <span className="date-cell">
                        <span className={`mono ${deal.late ? "raspberry-ink" : ""}`}>
                          {deal.close_date ? formatDate(deal.close_date) : "Not set"}
                        </span>
                        <LateBadge late={deal.late} />
                      </span>
                    </dd>
                  </dl>
                </Panel>
                <TimelinePanel
                  entries={deal.timeline}
                  target={{ deal_id: deal.id }}
                  context="deal"
                />
              </div>
            )
          }
        </LoadState>
      </main>
      {deal && (
        <>
          <DealForm open={editing} onOpenChange={setEditing} deal={deal} />
          <DeleteRecord
            target={deleting ? deal : undefined}
            onClose={() => setDeleting(false)}
            noun="deal"
            fetchImpact={dealImpact}
            describe={impactLines.deal}
            remove={(rid) => remove.mutateAsync(rid)}
            onDeleted={() => navigate("/deals")}
          />
        </>
      )}
    </>
  );
}
