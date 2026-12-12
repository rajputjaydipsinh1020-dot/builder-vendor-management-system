import { ChevronRight, FileText, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "./SubmitButton";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatInvoiceNumber, formatMoney } from "@/lib/money";
import { INVOICE_STATUSES, type InvoiceFilters } from "@/lib/queries";
import type { Invoice, Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EmptyState, StatusBadge, Td, Th } from "./common";

type ListProps = { invoices: Invoice[]; role: Role };

/** Builds a list URL that keeps the other filters. */
function listHref(role: Role, filters: InvoiceFilters) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
  const query = params.toString();
  return `/${role}/invoices${query ? `?${query}` : ""}`;
}

function StatusFilter({ role, filters }: { role: Role; filters: InvoiceFilters }) {
  return (
    <nav className="flex flex-wrap gap-1 rounded-xl border bg-card p-1 shadow-card sm:inline-flex" aria-label="Filter by status">
      {["all", ...INVOICE_STATUSES].map((s) => {
        const active = (filters.status || "all") === s;
        return (
          <Link key={s} href={listHref(role, { ...filters, status: s === "all" ? undefined : s })} aria-current={active ? "page" : undefined}
            className={cn("flex min-h-10 items-center rounded-md px-4 text-sm font-medium capitalize transition-colors",
              active ? "bg-chrome text-white shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            {s}
          </Link>
        );
      })}
    </nav>
  );
}

/** A plain GET form: searching puts ?q=… in the URL and keeps the other filters. */
function SearchBox({ role, filters }: { role: Role; filters: InvoiceFilters }) {
  const placeholder = role === "builder" ? "Invoice no., house or vendor" : "Invoice no., house or builder";
  return (
    <Form action={`/${role}/invoices`} className="flex flex-1 gap-2 sm:max-w-md" role="search">
      {filters.status && <input type="hidden" name="status" value={filters.status} />}
      {filters.house && <input type="hidden" name="house" value={filters.house} />}
      <Input name="q" type="search" defaultValue={filters.q} maxLength={60} placeholder={placeholder} aria-label="Search invoices" />
      <SubmitButton variant="outline" pendingText="Searching…"><Search aria-hidden />Search</SubmitButton>
    </Form>
  );
}

/** Phones: one card per invoice. */
function InvoiceCards({ invoices, role }: ListProps) {
  return (
    <ul className="space-y-3 md:hidden">
      {invoices.map((i) => (
        <li key={i.id}>
          <Link href={`/${role}/invoices/${i.id}`} className="block rounded-xl">
            <Card className="flex-row items-center gap-3 px-4 transition-shadow duration-200 hover:shadow-raised hover:ring-primary/40">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="code text-link">{formatInvoiceNumber(i.invoice_number)}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(i.created_at)}</span>
                </div>
                <p className="truncate font-medium">{i.house_name} · {role === "builder" ? i.vendor_name : i.builder_name}</p>
                <p className="text-sm text-muted-foreground">
                  Total <span className="font-mono font-semibold text-foreground tabular-nums">{formatMoney(i.total_amount)}</span>
                  {" · "}Balance <span className="font-mono tabular-nums">{formatMoney(i.outstanding_balance)}</span>
                </p>
                <div className="flex flex-wrap gap-2"><StatusBadge value={i.status} /><StatusBadge value={i.payment_status} /></div>
              </div>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Tablets and desktops: a full table. */
function InvoiceTable({ invoices, role }: ListProps) {
  return (
    <Card className="hidden gap-0 py-0 md:flex">
      <Table>
        <TableHeader>
          <TableRow>
            <Th>Invoice</Th><Th>Date</Th><Th>House</Th><Th>{role === "builder" ? "Vendor" : "Builder"}</Th>
            <Th className="text-right">Total</Th><Th className="text-right">Paid</Th><Th className="text-right">Balance</Th>
            <Th>Payment</Th><Th>Approval</Th>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((i) => (
            <TableRow key={i.id}>
              <Td><Link className="link code" href={`/${role}/invoices/${i.id}`}>{formatInvoiceNumber(i.invoice_number)}</Link></Td>
              <Td>{formatDate(i.created_at)}</Td>
              <Td>{i.house_name}</Td>
              <Td>{role === "builder" ? i.vendor_name : i.builder_name}</Td>
              <Td className="num font-semibold">{formatMoney(i.total_amount)}</Td>
              <Td className="num">{formatMoney(i.amount_paid)}</Td>
              <Td className="num">{formatMoney(i.outstanding_balance)}</Td>
              <Td><StatusBadge value={i.payment_status} /></Td>
              <Td><StatusBadge value={i.status} /></Td>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

/** Status tabs + search box, and a "clear" line while a search or house filter is active. */
function FilterBar({ role, filters }: { role: Role; filters: InvoiceFilters }) {
  return (
    <>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusFilter role={role} filters={filters} />
        <SearchBox role={role} filters={filters} />
      </div>
      {(filters.q || filters.house) && (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {filters.house ? "Showing invoices for one house" : "Showing search results"}{filters.q ? ` for “${filters.q}”` : ""}.
          <Button asChild variant="ghost" size="sm"><Link href={listHref(role, { status: filters.status })}><X aria-hidden />Clear</Link></Button>
        </p>
      )}
    </>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Invoice list with status tabs, a search box and an optional house filter.
 * compact = no filter bar (used inside the house page).
 */
export function InvoiceList({ invoices, role, filters = {}, compact = false }: ListProps & { filters?: InvoiceFilters; compact?: boolean }) {
  const filtered = Boolean(filters.q || filters.house || filters.status);
  return (
    <>
      {!compact && <FilterBar role={role} filters={filters} />}
      {invoices.length === 0 ? (
        <EmptyState icon={FileText}>{filtered ? "No invoices match these filters." : "No invoices yet."}</EmptyState>
      ) : (
        <>
          <InvoiceCards invoices={invoices} role={role} />
          <InvoiceTable invoices={invoices} role={role} />
        </>
      )}
    </>
  );
}
