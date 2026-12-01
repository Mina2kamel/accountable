import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { StatusBadge } from "../../shared/ui/Badges";
import { impactLines, DeleteRecord } from "../../shared/ui/ConfirmDelete";
import { EmptyState } from "../../shared/ui/EmptyState";
import { PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { TimelinePanel } from "../activities/Timeline";
import { DealForm } from "../deals/DealForm";
import { DealList } from "../organizations/OrganizationPage";
import { ContactForm } from "./ContactForm";
import { contactImpact, useContact, useDeleteContact } from "./api";

export function ContactPage() {
  const id = Number(useParams().id);
  const query = useContact(id);
  const navigate = useNavigate();
  const remove = useDeleteContact();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const contact = query.data;

  return (
    <>
      <PageBand>
        <div className="record-head">
          <div>
            <p className="kicker">
              <Users size={14} /> <Link to="/contacts">Contacts</Link>
            </p>
            <h1>{contact?.name ?? " "}</h1>
            {contact && (
              <div className="record-facts">
                <StatusBadge status={contact.status} />
                {contact.job_title && <span className="fact">{contact.job_title}</span>}
                {contact.organization_id && (
                  <>
                    <span className="sep">·</span>
                    <span className="fact">
                      <Link to={`/organizations/${contact.organization_id}`}>
                        {contact.organization_name}
                      </Link>
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
          {contact && (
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
            contact && (
              <div className="grid g-record">
                <div className="stack">
                  <Panel title="Details">
                    <dl className="details">
                      <dt>Organization</dt>
                      <dd>
                        {contact.organization_id ? (
                          <Link className="link" to={`/organizations/${contact.organization_id}`}>
                            {contact.organization_name}
                          </Link>
                        ) : (
                          "No organization"
                        )}
                      </dd>
                      <dt>Job title</dt>
                      <dd>{contact.job_title ?? "Not given"}</dd>
                      <dt>Email</dt>
                      <dd>
                        {contact.email ? (
                          <a className="link" href={`mailto:${contact.email}`}>
                            {contact.email}
                          </a>
                        ) : (
                          "Not given"
                        )}
                      </dd>
                      <dt>Phone</dt>
                      <dd className="mono">{contact.phone ?? "Not given"}</dd>
                      <dt>Status</dt>
                      <dd>
                        <StatusBadge status={contact.status} />
                      </dd>
                    </dl>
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
                    {contact.deals.length === 0 ? (
                      <EmptyState message="Not the main contact on any deal." />
                    ) : (
                      <DealList deals={contact.deals} />
                    )}
                  </Panel>
                </div>
                <TimelinePanel
                  entries={contact.timeline}
                  target={{ contact_id: contact.id }}
                  context="contact"
                />
              </div>
            )
          }
        </LoadState>
      </main>
      {contact && (
        <>
          <ContactForm open={editing} onOpenChange={setEditing} contact={contact} />
          <DealForm
            open={addingDeal}
            onOpenChange={setAddingDeal}
            defaults={{
              contactId: contact.id,
              organizationId: contact.organization_id ?? undefined,
            }}
          />
          <DeleteRecord
            target={deleting ? contact : undefined}
            onClose={() => setDeleting(false)}
            noun="contact"
            fetchImpact={contactImpact}
            describe={impactLines.contact}
            remove={(rid) => remove.mutateAsync(rid)}
            onDeleted={() => navigate("/contacts")}
          />
        </>
      )}
    </>
  );
}
