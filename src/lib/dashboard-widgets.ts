// The dashboard parts a super admin can switch on or off for each role (Settings page).
import type { Role, WidgetRow } from "./types";

export type WidgetDef = { key: string; label: string; hint: string };

export const WIDGETS: Record<Role, WidgetDef[]> = {
  builder: [
    { key: "hero", label: "Welcome banner", hint: "Approved purchases total and quick actions" },
    { key: "card_paid", label: "Total paid card", hint: "Paid on approved invoices" },
    { key: "card_outstanding", label: "Outstanding balance card", hint: "Still to be paid" },
    { key: "card_pending", label: "Awaiting approval card", hint: "Invoices waiting for review" },
    { key: "card_houses", label: "Houses card", hint: "Number of houses" },
    { key: "payment_progress", label: "Payment progress", hint: "Share of approved invoices paid" },
    { key: "status_split", label: "Invoices by status", hint: "Approved, pending, rejected" },
    { key: "top_houses", label: "Top houses", hint: "Largest approved purchases per house" },
    { key: "top_vendors", label: "Top vendors", hint: "Largest approved purchases per vendor" },
    { key: "recent_transactions", label: "Recent transactions", hint: "Latest invoices and payments" },
  ],
  vendor: [
    { key: "hero", label: "Welcome banner", hint: "Approved sales total and quick actions" },
    { key: "card_received", label: "Received card", hint: "Money received on approved invoices" },
    { key: "card_outstanding", label: "Outstanding card", hint: "Still to be received" },
    { key: "card_pending", label: "Awaiting approval card", hint: "Invoices waiting for review" },
    { key: "card_submitted", label: "Invoices submitted card", hint: "Number of invoices" },
    { key: "payment_progress", label: "Money received", hint: "Share of approved invoices paid" },
    { key: "status_split", label: "Invoices by status", hint: "Approved, pending, rejected" },
    { key: "sales_by_house", label: "Sales by house", hint: "Largest approved sales per house" },
    { key: "recent_transactions", label: "Recent transactions", hint: "Latest invoices and payments" },
  ],
  admin: [
    { key: "card_users", label: "Users card", hint: "All user accounts" },
    { key: "card_active", label: "Active users card", hint: "Accounts that can log in" },
    { key: "card_roles", label: "Roles card", hint: "Number of roles" },
    { key: "recent_users", label: "Newest users", hint: "The latest accounts created" },
  ],
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The widget keys to show for a role: everything is on unless a saved row switches it off.
 */
export function enabledWidgets(kind: Role, saved: Pick<WidgetRow, "widget_key" | "enabled">[]): Set<string> {
  const off = new Set(saved.filter((w) => !w.enabled).map((w) => w.widget_key));
  return new Set(WIDGETS[kind].map((w) => w.key).filter((key) => !off.has(key)));
}
