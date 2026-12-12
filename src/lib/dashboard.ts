// KPIs derived from dashboard_stats(): no extra query and no made-up numbers. Every value is
// null when there is nothing to divide by, so the page can say "no data yet" instead of "0%".
import type { DashboardStats } from "./types";

export type DashboardKpis = {
  approvedInvoices: number;
  /** Paid ÷ approved purchases (0–1). */
  collectedShare: number | null;
  /** Approved ÷ reviewed (approved + rejected) invoices (0–1). */
  approvalRate: number | null;
  /** Average approved invoice, in rupees (2 decimals). */
  averageApproved: number | null;
};

const ratio = (part: number, whole: number) => (whole > 0 ? Math.min(Math.max(part / whole, 0), 1) : null);

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Approved count, collection share, approval rate and average approved invoice,
 * worked out from the live dashboard totals (money in paise to avoid float drift).
 */
export function dashboardKpis(stats: DashboardStats): DashboardKpis {
  const total = Number(stats.total_invoices);
  const pending = Number(stats.pending_invoices);
  const rejected = Number(stats.rejected_invoices);
  const approved = Math.max(total - pending - rejected, 0);
  const purchasesPaise = Math.round(Number(stats.total_purchases) * 100);
  const paidPaise = Math.round(Number(stats.total_paid) * 100);

  return {
    approvedInvoices: approved,
    collectedShare: ratio(paidPaise, purchasesPaise),
    approvalRate: ratio(approved, approved + rejected),
    averageApproved: approved > 0 ? Math.round(purchasesPaise / approved) / 100 : null,
  };
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description A 0–1 share as a percentage with one decimal, rounded down so a part never shows as
 * 100% before it is complete ("–" when there is no data).
 */
export function formatShare(share: number | null): string {
  if (share === null) return "–";
  const tenths = Math.floor(share * 1000 + 1e-9); // the epsilon keeps 0.29 at 29.0, not 28.9
  return `${(tenths / 10).toFixed(1)}%`;
}

/** "1 invoice", "3 invoices". */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
