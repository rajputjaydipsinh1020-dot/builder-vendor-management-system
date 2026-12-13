"use client";
import { Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InvoiceFilters } from "@/lib/queries";
import type { Role } from "@/lib/types";

const APPROVAL = [{ value: "pending", label: "Pending" }, { value: "approved", label: "Approved" }, { value: "rejected", label: "Rejected" }];

/** Builds a list URL that keeps the other filters. */
export function listHref(role: Role, filters: InvoiceFilters) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
  const query = params.toString();
  return `/${role}/invoices${query ? `?${query}` : ""}`;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Server-side invoice filters in the table toolbar: a search box (Enter → ?q=, searches every
 * invoice, not only the latest 200), an "Approval: all ▾" dropdown (?status=) and Clear while a search or
 * house filter is active. Both keep the other filters.
 */
export function InvoiceToolbar({ role, filters }: { role: Role; filters: InvoiceFilters }) {
  const router = useRouter();
  const placeholder = role === "builder" ? "Invoice no., house or vendor" : "Invoice no., house or builder";
  return (
    <>
      <Form action={`/${role}/invoices`} role="search" className="relative w-full sm:max-w-xs">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {filters.house && <input type="hidden" name="house" value={filters.house} />}
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input name="q" type="search" defaultValue={filters.q} maxLength={60} placeholder={placeholder}
          aria-label="Search invoices (press Enter)" className="h-9 bg-card pl-9" />
      </Form>
      <select aria-label="Approval" value={filters.status ?? ""}
        onChange={(e) => router.push(listHref(role, { ...filters, status: e.target.value || undefined }))}
        className="h-9 rounded-lg border border-input bg-card px-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
        <option value="">Approval: all</option>
        {APPROVAL.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {(filters.q || filters.house) && (
        <Button asChild variant="ghost" size="sm">
          <Link href={listHref(role, { status: filters.status })}><X aria-hidden />Clear {filters.house ? "house filter" : "search"}</Link>
        </Button>
      )}
    </>
  );
}
