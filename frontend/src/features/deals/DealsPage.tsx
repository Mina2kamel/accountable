import { Plus } from "lucide-react";
import { useMemo, useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router";

import { formatDate } from "../../shared/lib/dates";
import { formatMoney } from "../../shared/lib/money";
import { STAGE_KEYS, isOpen } from "../../shared/lib/stages";
import { LateBadge, StageBadge } from "../../shared/ui/Badges";
import { impactLines, DeleteRecord } from "../../shared/ui/ConfirmDelete";
import { DataTable, type Column } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { Money } from "../../shared/ui/Money";
import { BandTitle, PageBand } from "../../shared/ui/PageBand";
import { Panel } from "../../shared/ui/Panel";
import { LoadState } from "../../shared/ui/ServerDown";
import { DealForm } from "./DealForm";
import { dealImpact, useDeals, useDeleteDeal, type Deal } from "./api";

const stop = (e: MouseEvent) => e.stopPropagation();

const COLUMNS: Column<Deal>[] = [
  { id: "name", header: "Name", value: (d) => d.name },
  {
    id: "organization",
    header: "Organization",
    value: (d) => d.organization_name,
    cell: (d) =>
      d.organization_id ? (
        <Link className="link" to={`/organizations/${d.organization_id}`} onClick={stop}>
          {d.organization_name}
        </Link>
      ) : null,
  },
  {
    id: "contact",
    header: "Main contact",
    value: (d) => d.contact_name,
    cell: (d) =>
      d.contact_id ? (
        <Link className="link" to={`/contacts/${d.contact_id}`} onClick={stop}>
          {d.contact_name}
        </Link>
      ) : null,
  },
  {
    id: "stage",
    header: "Stage",
    kind: "number",
    search: false,
    value: (d) => STAGE_KEYS.indexOf(d.stage),
    cell: (d) => <StageBadge stage={d.stage} />,
  },
  {
    id: "value",
    header: "Value",
    kind: "number",
    align: "right",
    value: (d) => d.value,
    cell: (d) => <Money value={d.value} />,
  },
  {
    id: "probability",
    header: "Probability",
    kind: "number",
    align: "right",
    value: (d) => d.probability,
    cell: (d) => <span className="mono">{d.probability}%</span>,
  },
  {
    id: "expected",
    header: "Expected revenue",
    kind: "number",
    align: "right",
    value: (d) => d.expected_revenue,
    cell: (d) => <Money value={d.expected_revenue} />,
  },
  {
    id: "close_date",
    header: "Close date",
    kind: "date",
    value: (d) => d.close_date,
    cell: (d) => (
      <span className="date-cell">
        <span className={`mono ${d.late ? "raspberry-ink" : ""}`}>{formatDate(d.close_date)}</span>
        <LateBadge late={d.late} />
      </span>
    ),
  },
];

export function DealsPage() {
  const query = useDeals();
  const navigate = useNavigate();
  const remove = useDeleteDeal();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | undefined>();
  const [deleting, setDeleting] = useState<Deal | undefined>();
  const rows = useMemo(() => query.data ?? [], [query.data]);
  const open = rows.filter((d) => isOpen(d.stage));
  const late = open.filter((d) => d.late).length;
  const openValue = open.reduce((t, d) => t + d.value, 0);

  return (
    <>
      <PageBand>
        <BandTitle
          title="Deals"
          sub={
            query.data && `${open.length} open deals worth ${formatMoney(openValue)} · ${late} late`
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
                noun="deal"
                label="Deals"
                searchPlaceholder="Search deals"
                onOpen={(d) => navigate(`/deals/${d.id}`)}
                onEdit={setEditing}
                onDelete={setDeleting}
                tools={
                  <button type="button" className="btn" onClick={() => setAdding(true)}>
                    <Plus size={16} /> New deal
                  </button>
                }
                empty={
                  <EmptyState
                    message="No deals yet."
                    action={
                      <button type="button" className="btn" onClick={() => setAdding(true)}>
                        Add a deal
                      </button>
                    }
                  />
                }
              />
            )}
          </LoadState>
        </Panel>
      </main>
      <DealForm open={adding} onOpenChange={setAdding} />
      <DealForm open={!!editing} onOpenChange={(o) => !o && setEditing(undefined)} deal={editing} />
      <DeleteRecord
        target={deleting}
        onClose={() => setDeleting(undefined)}
        noun="deal"
        fetchImpact={dealImpact}
        describe={impactLines.deal}
        remove={(id) => remove.mutateAsync(id)}
      />
    </>
  );
}
