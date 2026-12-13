"use client";
import { Search, SearchX, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import ReactDataTable, { type TableColumn, type TableStyles } from "react-data-table-component";
import "react-data-table-component/css";
import { Input } from "@/components/ui/input";

export type { TableColumn };

/** A dropdown filter in the toolbar ("Status: all ▾"); value(row) is compared with the chosen option. */
export type TableFilter<T> = {
  label: string;
  options: readonly { value: string; label: string }[];
  value: (row: T) => string;
  /** Pre-selected option, e.g. from ?status= in the address. */
  initial?: string;
};

export type TableEmpty = { icon: LucideIcon; title: string; description: string; action?: React.ReactNode };

// react-data-table-component styled with the app's CSS tokens (globals.css), so it follows the theme.
const STYLES: TableStyles = {
  table: { style: { backgroundColor: "transparent" } },
  headRow: { style: { backgroundColor: "color-mix(in oklch, var(--muted) 60%, var(--card))", borderBottomColor: "var(--border)", minHeight: "44px" } },
  headCells: { style: { fontSize: "0.8125rem", fontWeight: 500, color: "var(--muted-foreground)", paddingInline: "16px" } },
  cells: { style: { paddingInline: "16px" } },
  rows: {
    style: { fontSize: "0.875rem", color: "var(--foreground)", backgroundColor: "var(--card)", minHeight: "52px" },
    highlightOnHoverStyle: { backgroundColor: "var(--accent)", borderBottomColor: "var(--border)", outline: "none" },
  },
  pagination: { style: { borderTopColor: "var(--border)", color: "var(--muted-foreground)", backgroundColor: "var(--card)" } },
  noData: { style: { backgroundColor: "var(--card)" } },
};

function EmptyView({ icon: Icon, title, description, action }: TableEmpty) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

const NO_MATCH: TableEmpty = { icon: SearchX, title: "Nothing matches", description: "Try other words or set the filters back to all." };

/**
 * The library fires onRowClicked only when the click lands on the cell itself, so content inside custom
 * cells would swallow it. Display-only cells let clicks through; action columns (button: true) keep theirs.
 */
function passRowClicks<T>(columns: TableColumn<T>[]): TableColumn<T>[] {
  return columns.map((column) => {
    const { cell } = column;
    if (!cell || column.button) return column;
    return { ...column, cell: (...args: Parameters<typeof cell>) => <div className="pointer-events-none min-w-0">{cell(...args)}</div> };
  });
}

function FilterSelect({ filter, value, onChange }: { filter: TableFilter<unknown>; value: string; onChange: (value: string) => void }) {
  return (
    <select aria-label={filter.label} value={value} onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded-lg border border-input bg-card px-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
      <option value="">{filter.label}: all</option>
      {filter.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** The rows left after the search box and the filter dropdowns. */
function useRows<T>(data: T[], searchText: ((row: T) => string) | undefined, filters: TableFilter<T>[], chosen: { query: string; values: Record<string, string> }) {
  return useMemo(() => {
    const q = chosen.query.trim().toLowerCase();
    return data.filter((row) =>
      (!q || !searchText || searchText(row).toLowerCase().includes(q)) &&
      filters.every((f) => !chosen.values[f.label] || f.value(row) === chosen.values[f.label]));
  }, [data, searchText, filters, chosen]);
}

type Props<T> = {
  columns: TableColumn<T>[];
  data: T[];
  /** Text a row is searched by; leave out to hide the search box. */
  searchText?: (row: T) => string;
  searchLabel?: string;
  filters?: TableFilter<T>[];
  /** Extra toolbar controls before the filters, e.g. a server-side (URL) search. */
  toolbar?: React.ReactNode;
  /** The page's main button (e.g. "Add user"), right end of the toolbar. */
  action?: React.ReactNode;
  empty: TableEmpty;
  /** Clicking a row (outside the Action icons) does this, e.g. open Edit or the detail page. */
  onRowClick?: (row: T) => void;
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Every list page's table, laid out like the SEPL admin: a toolbar (search, filter dropdowns,
 * main button on the right) above a bordered react-data-table-component card with sortable columns,
 * 10 / 20 / 50 / 100 rows per page, clickable rows, an Action column of icon buttons and an empty state with an icon.
 */
export function DataTable<T>({ columns, data, searchText, searchLabel = "Search", filters = [], toolbar, action, empty, onRowClick }: Props<T>) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<Record<string, string>>(() => Object.fromEntries(filters.map((f) => [f.label, f.initial ?? ""])));
  const rows = useRows(data, searchText, filters, useMemo(() => ({ query, values: chosen }), [query, chosen]));
  const tableColumns = useMemo(() => (onRowClick ? passRowClicks(columns) : columns), [columns, onRowClick]);
  const narrowed = data.length > 0 && rows.length === 0;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {searchText && (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={searchLabel} aria-label={searchLabel} className="h-9 bg-card pl-9" />
          </div>
        )}
        {toolbar}
        {filters.map((f) => (
          <FilterSelect key={f.label} filter={f as TableFilter<unknown>} value={chosen[f.label] ?? ""} onChange={(v) => setChosen({ ...chosen, [f.label]: v })} />
        ))}
        {action && <div className="ml-auto flex items-center gap-2">{action}</div>}
      </div>
      <div className="overflow-hidden rounded-xl border bg-card shadow-card">
        <ReactDataTable columns={tableColumns} data={rows} customStyles={STYLES} responsive highlightOnHover
          pagination paginationPerPage={10} paginationRowsPerPageOptions={[10, 20, 50, 100]}
          pointerOnHover={!!onRowClick} onRowClicked={onRowClick}
          noDataComponent={<EmptyView {...(narrowed ? NO_MATCH : empty)} />} />
      </div>
    </section>
  );
}
