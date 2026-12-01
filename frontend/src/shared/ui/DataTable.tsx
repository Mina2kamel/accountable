import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { SearchBox } from "./SearchBox";

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: { text: sortFn_text, basic: sortFn_basic },
  filterFns: { includesString: filterFn_includesString },
});

type Value = string | number | null | undefined;

/** A column: `value` is what it sorts and searches by, `cell` how it looks. */
export interface Column<T> {
  id: string;
  header: string;
  value: (row: T) => Value;
  cell?: (row: T) => ReactNode;
  /** Text sorts A to Z ignoring case; numbers and dates low to high (T2). */
  kind?: "text" | "number" | "date";
  /** Whether the search box looks in this column. Text columns do by default (T1). */
  search?: boolean;
  align?: "right";
}

interface DataTableProps<T extends { id: number }> {
  rows: T[];
  columns: Column<T>[];
  /** For labels: "organization" gives "Edit organization", "Delete organization". */
  noun: string;
  searchPlaceholder: string;
  onOpen: (row: T) => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  /** Extra controls beside the search box, such as a filter or the "New ..." button. */
  tools?: ReactNode;
  /** Shown when there are no rows at all (before any search). */
  empty?: ReactNode;
  /** Row filter applied before the search, such as the contact status filter. */
  label: string;
}

export function DataTable<T extends { id: number }>(props: DataTableProps<T>) {
  const { rows, columns, noun, onOpen, onEdit, onDelete } = props;
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const searchable = useMemo(
    () =>
      new Set(columns.filter((c) => c.search ?? (c.kind ?? "text") === "text").map((c) => c.id)),
    [columns],
  );

  const tableColumns = useMemo(() => {
    const helper = createColumnHelper<typeof features, T>();
    return helper.columns(
      columns.map((c) =>
        helper.accessor((row: T) => c.value(row) ?? undefined, {
          id: c.id,
          header: c.header,
          sortFn: (c.kind ?? "text") === "text" ? "text" : "basic",
          sortUndefined: "last",
        }),
      ),
    );
  }, [columns]);

  const table = useTable({
    features,
    columns: tableColumns,
    data: rows,
    getRowId: (row: T) => String(row.id),
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) => searchable.has(column.id),
    enableSortingRemoval: false,
    sortDescFirst: false,
  });

  const byId = useMemo(() => Object.fromEntries(columns.map((c) => [c.id, c])), [columns]);
  const visible = table.getRowModel().rows;

  return (
    <div>
      <div className="table-tools">
        <SearchBox
          value={globalFilter}
          onChange={setGlobalFilter}
          placeholder={props.searchPlaceholder}
        />
        <div className="spacer" />
        {props.tools}
      </div>
      {rows.length === 0 && props.empty ? (
        props.empty
      ) : (
        <table className="data-table" aria-label={props.label}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const col = byId[header.column.id];
                  const sorted = header.column.getIsSorted();
                  const Icon =
                    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
                  return (
                    <th
                      key={header.id}
                      className={col.align === "right" ? "num" : undefined}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      <button type="button" onClick={header.column.getToggleSortingHandler()}>
                        {col.header}
                        <Icon size={13} strokeWidth={2.2} opacity={sorted ? 1 : 0.45} aria-hidden />
                      </button>
                    </th>
                  );
                })}
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} onClick={() => onOpen(row.original)}>
                {columns.map((c) => (
                  <td key={c.id} className={c.align === "right" ? "num" : undefined}>
                    {c.cell ? c.cell(row.original) : (c.value(row.original) ?? "")}
                  </td>
                ))}
                <td className="actions" onClick={(e) => e.stopPropagation()}>
                  <span className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Edit ${noun}`}
                      title="Edit"
                      onClick={() => onEdit(row.original)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Delete ${noun}`}
                      title="Delete"
                      onClick={() => onDelete(row.original)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > 0 && visible.length === 0 && (
        <div className="no-matches">
          <p>No matches</p>
          <button type="button" className="btn btn-quiet small" onClick={() => setGlobalFilter("")}>
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}
