import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { formatDate } from "../../shared/lib/dates";
import { impactLines, DeleteRecord } from "../../shared/ui/ConfirmDelete";
import { LateBadge, StageBadge, StatusBadge } from "../../shared/ui/Badges";
import { EmptyState } from "../../shared/ui/EmptyState";
import { Money } from "../../shared/ui/Money";
import { PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { ContactForm } from "../contacts/ContactForm";
import { DealForm } from "../deals/DealForm";
import { OrganizationForm } from "./OrganizationForm";
import { WebsiteLink } from "./OrganizationsPage";
import { organizationImpact, useDeleteOrganization, useOrganization, type LinkedDeal } from "./api";

export function DealList({ deals }: { deals: LinkedDeal[] }) {
  return (
    <ul className="link-list">
      {deals.map((d) => (
        <li key={d.id}>
          <Link to={`/deals/${d.id}`}>
            <span>
              <span className="name">{d.name}</span>
              <span className="sub" style={{ display: "block" }}>
                {d.close_date ? `Close ${formatDate(d.close_date)}` : "No close date"}
              </span>
            </span>
            <span className="right">
              <LateBadge late={d.late} />
              <Money value={d.value} />
              <StageBadge stage={d.stage} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OrganizationPage() {
  const id = Number(useParams().id);
  const query = useOrganization(id);
  const navigate = useNavigate();
  const remove = useDeleteOrganization();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const org = query.data;

  return (
    <>
      <PageBand>
        <div className="record-head">
          <div>
            <p className="kicker">
              <Building2 size={14} /> <Link to="/organizations">Organizations</Link>
            </p>
            <h1>{org?.name ?? " "}</h1>
            {org && (
              <div className="record-facts">
                {org.industry && <span className="fact">{org.industry}</span>}
                {org.industry && <span className="sep">·</span>}
                <span className="fact">{org.contact_count} contacts</span>
                <span className="sep">·</span>
                <span className="fact">
                  {org.open_deal_count} open deals worth <Money value={org.open_value} />
                </span>
              </div>
            )}
          </div>
          {org && (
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
      </PageBand>
      <main className="main">
        <LoadState isPending={query.isPending} error={query.error}>
          {() =>
            org && (
              <div className="grid g-record">
                <Panel title="Details">
                  <dl className="details">
                    <dt>Industry</dt>
                    <dd>{org.industry ?? "Not given"}</dd>
                    <dt>Website</dt>
                    <dd>{org.website ? <WebsiteLink website={org.website} /> : "Not given"}</dd>
                  </dl>
                  {org.notes && <p className="notes">{org.notes}</p>}
                </Panel>
                <div className="stack">
                  <Panel
                    title="Contacts"
                    label="Contacts"
                    aside={
                      <button
                        type="button"
                        className="btn btn-quiet small"
                        onClick={() => setAddingContact(true)}
                      >
                        <Plus size={14} /> New contact
                      </button>
                    }
                  >
                    {org.contacts.length === 0 ? (
                      <EmptyState message="No contacts yet." />
                    ) : (
                      <ul className="link-list">
                        {org.contacts.map((c) => (
                          <li key={c.id}>
                            <Link to={`/contacts/${c.id}`}>
                              <span>
                                <span className="name">{c.name}</span>
                                <span className="sub" style={{ display: "block" }}>
                                  {c.job_title ?? c.email ?? ""}
                                </span>
                              </span>
                              <span className="right">
                                <StatusBadge status={c.status} />
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>
                  <Panel
                    title="Deals"
                    label="Deals"
                    aside={
                      <button
                        type="button"
                        className="btn btn-quiet small"
                        onClick={() => setAddingDeal(true)}
                      >
                        <Plus size={14} /> New deal
                      </button>
                    }
                  >
                    {org.deals.length === 0 ? (
                      <EmptyState message="No deals yet." />
                    ) : (
                      <DealList deals={org.deals} />
                    )}
                  </Panel>
                </div>
              </div>
            )
          }
        </LoadState>
      </main>
      {org && (
        <>
          <OrganizationForm open={editing} onOpenChange={setEditing} organization={org} />
          <ContactForm
            open={addingContact}
            onOpenChange={setAddingContact}
            organizationId={org.id}
          />
          <DealForm
            open={addingDeal}
            onOpenChange={setAddingDeal}
            defaults={{ organizationId: org.id }}
          />
          <DeleteRecord
            target={deleting ? org : undefined}
            onClose={() => setDeleting(false)}
            noun="organization"
            fetchImpact={organizationImpact}
            describe={impactLines.organization}
            remove={(rid) => remove.mutateAsync(rid)}
            onDeleted={() => navigate("/organizations")}
          />
        </>
      )}
    </>
  );
}
