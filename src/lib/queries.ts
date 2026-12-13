// Database reads used by more than one page. RLS decides which rows come back,
// so the same function works safely for builders and vendors.
import { notFound } from "next/navigation";
import { createClient } from "./supabase/server";
import { cleanSearch, invoiceNumberFrom, isUuid } from "./search";
import type { DashboardStats, Invoice, InvoiceItem, InvoiceStatus, Payment, PurchaseSummary, Transaction } from "./types";

export async function getDashboard() {
  const supabase = await createClient();
  const [stats, recent] = await Promise.all([
    supabase.rpc("dashboard_stats").single(),
    supabase.from("recent_transactions").select("*").order("happened_at", { ascending: false }).limit(8),
  ]);
  if (stats.error || recent.error) throw new Error("Could not load the dashboard.");
  return { stats: stats.data as DashboardStats, recent: recent.data as Transaction[] };
}

export const INVOICE_STATUSES: InvoiceStatus[] = ["pending", "approved", "rejected"];

export type InvoiceFilters = { status?: string; house?: string; q?: string };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Latest 200 invoices the user may see, filtered by approval status, house id and a
 * search text (invoice number, or part of the house / vendor / builder name). Bad filter values are ignored.
 */
export async function getInvoices(filters: InvoiceFilters = {}) {
  const supabase = await createClient();
  let query = supabase.from("invoices").select("*").order("created_at", { ascending: false }).limit(200);
  if (INVOICE_STATUSES.includes(filters.status as InvoiceStatus)) query = query.eq("status", filters.status as string);
  if (filters.house && isUuid(filters.house)) query = query.eq("house_id", filters.house);

  const number = invoiceNumberFrom(filters.q ?? "");
  const text = cleanSearch(filters.q ?? "");
  if (number) query = query.eq("invoice_number", number);
  else if (text) query = query.or(`house_name.ilike.%${text}%,vendor_name.ilike.%${text}%,builder_name.ilike.%${text}%`);

  const { data, error } = await query;
  if (error) throw new Error("Could not load invoices.");
  return data as Invoice[];
}

export async function getInvoice(id: string) {
  const supabase = await createClient();
  const { data: invoice, error } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  // 22P02 = the id in the URL is not a valid UUID
  if (error && error.code !== "22P02") throw new Error("Could not load the invoice.");
  if (!invoice) notFound();

  const [items, payments] = await Promise.all([
    supabase.from("invoice_items").select("*").eq("invoice_id", id).order("line_number"),
    supabase.from("payments").select("*").eq("invoice_id", id).order("paid_at"),
  ]);
  if (items.error || payments.error) throw new Error("Could not load the invoice.");
  return {
    invoice: invoice as Invoice,
    items: items.data as InvoiceItem[],
    payments: payments.data as Payment[],
  };
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Approved totals per house or per vendor (top 10 by purchases) for the dashboards.
 * Returns null when the view cannot be read, so one missing summary does not break the whole page.
 */
export async function getPurchaseSummary(by: "house" | "vendor"): Promise<PurchaseSummary[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from(`${by}_purchase_summary`).select("*")
    .order("total_purchases", { ascending: false }).limit(10);
  if (error) {
    // PGRST205 = the view does not exist: run supabase/upgrade-001.sql on the database.
    console.error("getPurchaseSummary", { code: error.code, view: `${by}_purchase_summary` }, error);
    return null;
  }
  return data as PurchaseSummary[];
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Approved purchases, paid and outstanding for one house, or null when it has none yet.
 */
export async function getHouseSummary(houseId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("house_purchase_summary").select("*").eq("house_id", houseId).maybeSingle();
  if (error) throw new Error("Could not load the house totals.");
  return data as PurchaseSummary | null;
}

export type MonthPoint = { month: string; label: string; invoices: number; approved: number; paid: number };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description The last 6 months (oldest first, empty months = 0) of invoices and approved / paid amounts
 * the user may see (RLS). Null when the view is missing (run supabase/upgrade-003.sql), so the rest of
 * the dashboard still loads.
 */
export async function getMonthlySummary(): Promise<MonthPoint[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("invoice_monthly_summary").select("*");
  if (error) {
    // console.error("getMonthlySummary", { code: error.code });
    return null;
  }
  const rows = data as { month: string; invoices: number; approved_amount: number; paid_amount: number }[];
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    const month = d.toISOString().slice(0, 10);
    const row = rows.find((r) => r.month === month);
    return {
      month,
      label: d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
      invoices: Number(row?.invoices ?? 0),
      approved: Number(row?.approved_amount ?? 0),
      paid: Number(row?.paid_amount ?? 0),
    };
  });
}
