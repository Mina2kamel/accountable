import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { formatMoney } from "../../shared/lib/money";
import { impactLines, DeleteRecord } from "../../shared/ui/ConfirmDelete";
import { DataTable, type Column } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { Money } from "../../shared/ui/Money";
import { BandTitle, PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { OrganizationForm } from "./OrganizationForm";
import {
  organizationImpact,
  useDeleteOrganization,
  useOrganizations,
  websiteHref,
  type Organization,
} from "./api";

export function WebsiteLink({ website }: { website: string | null }) {
  if (!website) return null;
  return (
    <a
      className="link"
      href={websiteHref(website)}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
    >
      {website}
    </a>
  );
}

const COLUMNS: Column<Organization>[] = [
  { id: "name", header: "Name", value: (o) => o.name },
  { id: "industry", header: "Industry", value: (o) => o.industry },
  {
    id: "website",
    header: "Website",
    value: (o) => o.website,
    cell: (o) => <WebsiteLink website={o.website} />,
  },
  {
    id: "contacts",
    header: "Contacts",
    kind: "number",
    align: "right",
    value: (o) => o.contact_count,
    cell: (o) => <span className="mono">{o.contact_count}</span>,
  },
  {
    id: "open_deals",
    header: "Open deals",
    kind: "number",
    align: "right",
    value: (o) => o.open_deal_count,
    cell: (o) => <span className="mono">{o.open_deal_count}</span>,
  },
  {
    id: "open_value",
    header: "Open value",
    kind: "number",
    align: "right",
    value: (o) => o.open_value,
    cell: (o) => <Money value={o.open_value} />,
  },
];

export function OrganizationsPage() {
  const query = useOrganizations();
  const navigate = useNavigate();
  const remove = useDeleteOrganization();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Organization | undefined>();
  const [deleting, setDeleting] = useState<Organization | undefined>();
  const rows = query.data ?? [];
  const openValue = useMemo(
    () => (query.data ?? []).reduce((t, o) => t + o.open_value, 0),
    [query.data],
  );

  const newButton = (
    <button type="button" className="btn" onClick={() => setAdding(true)}>
      <Plus size={16} /> New organization
    </button>
  );

  return (
    <>
      <PageBand>
        <BandTitle
          title="Organizations"
          sub={
            query.data && `${rows.length} organizations · ${formatMoney(openValue)} in open deals`
          }
        />
      </PageBand>
      <main className="main">
        <Panel>
          <LoadState isPending={query.isPending} error={query.error}>
            {() => (
              <DataTable
                rows={rows}
                columns={COLUMNS}
                noun="organization"
                label="Organizations"
                searchPlaceholder="Search organizations"
                onOpen={(o) => navigate(`/organizations/${o.id}`)}
                onEdit={setEditing}
                onDelete={setDeleting}
                tools={newButton}
                empty={
                  <EmptyState
                    message="No organizations yet."
                    action={
                      <button type="button" className="btn" onClick={() => setAdding(true)}>
                        Add an organization
                      </button>
                    }
                  />
                }
              />
            )}
          </LoadState>
        </Panel>
      </main>
      <OrganizationForm open={adding} onOpenChange={setAdding} />
      <OrganizationForm
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(undefined)}
        organization={editing}
      />
      <DeleteRecord
        target={deleting}
        onClose={() => setDeleting(undefined)}
        noun="organization"
        fetchImpact={organizationImpact}
        describe={impactLines.organization}
        remove={(id) => remove.mutateAsync(id)}
      />
    </>
  );
}
