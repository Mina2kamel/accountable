import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { STATUSES, type Status } from "../../shared/lib/stages";
import { StatusBadge } from "../../shared/ui/Badges";
import { impactLines, DeleteRecord } from "../../shared/ui/ConfirmDelete";
import { DataTable, type Column } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { BandTitle, PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { ContactForm } from "./ContactForm";
import { contactImpact, useContacts, useDeleteContact, type Contact } from "./api";

const COLUMNS: Column<Contact>[] = [
  { id: "name", header: "Name", value: (c) => c.name },
  {
    id: "organization",
    header: "Organization",
    value: (c) => c.organization_name,
    cell: (c) =>
      c.organization_id ? (
        <Link
          className="link"
          to={`/organizations/${c.organization_id}`}
          onClick={(e) => e.stopPropagation()}
        >
          {c.organization_name}
        </Link>
      ) : null,
  },
  { id: "job_title", header: "Job title", value: (c) => c.job_title },
  { id: "email", header: "Email", value: (c) => c.email },
  {
    id: "phone",
    header: "Phone",
    value: (c) => c.phone,
    cell: (c) => <span className="mono">{c.phone}</span>,
  },
  {
    id: "status",
    header: "Status",
    value: (c) => STATUSES.findIndex((s) => s.key === c.status),
    kind: "number",
    search: false,
    cell: (c) => <StatusBadge status={c.status} />,
  },
];

type Filter = "all" | Status;

/** All, Lead, Qualified, Customer, each with a count (C2). */
function StatusFilter({
  contacts,
  value,
  onChange,
}: {
  contacts: Contact[];
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const options: { key: Filter; name: string; count: number }[] = [
    { key: "all", name: "All", count: contacts.length },
    ...STATUSES.map((s) => ({
      key: s.key,
      name: s.name,
      count: contacts.filter((c) => c.status === s.key).length,
    })),
  ];
  return (
    <div className="tabs" role="group" aria-label="Filter by status">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
        >
          {o.name} <span className="count">{o.count}</span>
        </button>
      ))}
    </div>
  );
}

export function ContactsPage() {
  const query = useContacts();
  const navigate = useNavigate();
  const remove = useDeleteContact();
  const [params, setParams] = useSearchParams();
  const filter = (params.get("status") as Filter | null) ?? "all";
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Contact | undefined>();
  const [deleting, setDeleting] = useState<Contact | undefined>();
  const all = useMemo(() => query.data ?? [], [query.data]);
  const rows = useMemo(
    () => (filter === "all" ? all : all.filter((c) => c.status === filter)),
    [all, filter],
  );

  const setFilter = (f: Filter) => setParams(f === "all" ? {} : { status: f }, { replace: true });
  const leads = all.filter((c) => c.status === "lead").length;
  const customers = all.filter((c) => c.status === "customer").length;

  return (
    <>
      <PageBand>
        <BandTitle
          title="Contacts"
          sub={query.data && `${all.length} contacts · ${leads} leads · ${customers} customers`}
        />
      </PageBand>
      <main className="main">
        <Panel>
          <LoadState isPending={query.isPending} error={query.error}>
            {() => (
              <DataTable
                rows={rows}
                columns={COLUMNS}
                noun="contact"
                label="Contacts"
                searchPlaceholder="Search contacts"
                onOpen={(c) => navigate(`/contacts/${c.id}`)}
                onEdit={setEditing}
                onDelete={setDeleting}
                tools={
                  <>
                    <StatusFilter contacts={all} value={filter} onChange={setFilter} />
                    <button type="button" className="btn" onClick={() => setAdding(true)}>
                      <Plus size={16} /> New contact
                    </button>
                  </>
                }
                empty={
                  all.length === 0 ? (
                    <EmptyState
                      message="No contacts yet."
                      action={
                        <button type="button" className="btn" onClick={() => setAdding(true)}>
                          Add a contact
                        </button>
                      }
                    />
                  ) : (
                    <EmptyState message="No contacts with this status." />
                  )
                }
              />
            )}
          </LoadState>
        </Panel>
      </main>
      <ContactForm open={adding} onOpenChange={setAdding} />
      <ContactForm
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(undefined)}
        contact={editing}
      />
      <DeleteRecord
        target={deleting}
        onClose={() => setDeleting(undefined)}
        noun="contact"
        fetchImpact={contactImpact}
        describe={impactLines.contact}
        remove={(id) => remove.mutateAsync(id)}
      />
    </>
  );
}
