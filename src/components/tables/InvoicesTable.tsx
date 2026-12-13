"use client";
import { ClipboardCheck, Eye, FileText, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/common";
import { formatDate, formatInvoiceNumber, formatMoney } from "@/lib/money";
import type { Invoice, Role } from "@/lib/types";
import { DataTable, type TableColumn, type TableEmpty, type TableFilter } from "./DataTable";
import { ACTION_COLUMN, RowActions, type RowAction } from "./RowActions";

type Props = {
  invoices: Invoice[];
  role: Role;
  /** Builder with Invoices: approve → a Review item on pending invoices. */
  canReview?: boolean;
  /** Vendor with Payments: create → a Record payment item while a balance is open. */
  canPay?: boolean;
  /** A search / filter is active → "No invoices match" instead of "No invoices yet". */
  filtered?: boolean;
  /** Server-side search / approval filter (InvoiceToolbar); left out inside the house page. */
  toolbar?: React.ReactNode;
  action?: React.ReactNode;
};

const PAYMENT: TableFilter<Invoice> = {
  label: "Payment",
  options: [{ value: "unpaid", label: "Unpaid" }, { value: "partially_paid", label: "Partially paid" }, { value: "paid", label: "Fully paid" }],
  value: (i) => i.payment_status,
};

const NO_INVOICES: Record<"none" | "filtered", TableEmpty> = {
  none: { icon: FileText, title: "No invoices yet", description: "Invoices appear here as soon as they are submitted." },
  filtered: { icon: FileText, title: "No invoices match", description: "Try another search or set Approval back to all." },
};

const money = (value: number) => <span className="font-mono tabular-nums">{formatMoney(value)}</span>;

function invoiceColumns(role: Role, actions: (i: Invoice) => RowAction[]): TableColumn<Invoice>[] {
  const href = (i: Invoice) => `/${role}/invoices/${i.id}`;
  return [
    { name: "Invoice", selector: (i) => i.invoice_number, sortable: true,
      cell: (i) => <Link className="link code" href={href(i)}>{formatInvoiceNumber(i.invoice_number)}</Link> },
    { name: "Date", selector: (i) => i.created_at, sortable: true, cell: (i) => formatDate(i.created_at) },
    { name: "House", selector: (i) => i.house_name, sortable: true, wrap: true },
    { name: role === "builder" ? "Vendor" : "Builder", selector: (i) => (role === "builder" ? i.vendor_name : i.builder_name), sortable: true, wrap: true },
    { name: "Total", selector: (i) => Number(i.total_amount), sortable: true, right: true, cell: (i) => money(i.total_amount) },
    { name: "Balance", selector: (i) => Number(i.outstanding_balance), sortable: true, right: true, cell: (i) => money(i.outstanding_balance) },
    { name: "Payment", selector: (i) => i.payment_status, sortable: true, cell: (i) => <StatusBadge value={i.payment_status} /> },
    { name: "Approval", selector: (i) => i.status, sortable: true, cell: (i) => <StatusBadge value={i.status} /> },
    { ...ACTION_COLUMN, cell: (i) => <RowActions name={formatInvoiceNumber(i.invoice_number)} actions={actions(i)} /> },
  ];
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Invoice list (builder or vendor): number, date, house, the other party, money and both
 * statuses, with a Payment filter. A row click opens the invoice; the Action column = View, plus Review (builder)
 * or Record payment (vendor) when the role has that right; both open the invoice page where that form is.
 */
export function InvoicesTable({ invoices, role, canReview = false, canPay = false, filtered = false, toolbar, action }: Props) {
  const router = useRouter();
  const href = (i: Invoice) => `/${role}/invoices/${i.id}`;
  const actions = (i: Invoice): RowAction[] => [
    { label: "View", icon: Eye, href: href(i) },
    ...(canReview && i.status === "pending" ? [{ label: "Review (approve / reject)", icon: ClipboardCheck, href: href(i) }] : []),
    ...(canPay && i.status !== "rejected" && Number(i.outstanding_balance) > 0 ? [{ label: "Record payment", icon: Wallet, href: href(i) }] : []),
  ];
  return (
    <DataTable columns={invoiceColumns(role, actions)} data={invoices} toolbar={toolbar} action={action}
      filters={toolbar ? [PAYMENT] : []} onRowClick={(i) => router.push(href(i))} empty={filtered ? NO_INVOICES.filtered : NO_INVOICES.none} />
  );
}
