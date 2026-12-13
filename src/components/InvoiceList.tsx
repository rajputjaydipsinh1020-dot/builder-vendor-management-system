import type { InvoiceFilters } from "@/lib/queries";
import type { Invoice, Role } from "@/lib/types";
import { InvoiceToolbar } from "./InvoiceToolbar";
import { InvoicesTable } from "./tables/InvoicesTable";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Invoice list page body: toolbar (search, Approval and Payment filters, the page's main button)
 * above the invoices table (Action column: view, review / record payment by right).
 * compact = no toolbar (used inside the house page).
 */
export function InvoiceList({ invoices, role, filters = {}, compact = false, canReview, canPay, action }: {
  invoices: Invoice[]; role: Role; filters?: InvoiceFilters; compact?: boolean; canReview?: boolean; canPay?: boolean; action?: React.ReactNode;
}) {
  return (
    <InvoicesTable invoices={invoices} role={role} canReview={canReview} canPay={canPay} action={action}
      toolbar={compact ? undefined : <InvoiceToolbar role={role} filters={filters} />}
      filtered={Boolean(filters.q || filters.house || filters.status)} />
  );
}
