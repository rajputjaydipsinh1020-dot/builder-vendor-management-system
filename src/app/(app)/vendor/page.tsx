import { Clock, FileText, IndianRupee, Wallet } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState, StatCard } from "@/components/common";
import { PaymentProgress, StatusSplit } from "@/components/DashboardCharts";
import { DashboardHero } from "@/components/DashboardHero";
import { NewInvoiceDrawer } from "@/components/NewInvoiceDrawer";
import { RankedBars, toRankedRow } from "@/components/RankedBars";
import { TransactionsTable } from "@/components/TransactionsTable";
import { getWidgetFilter } from "@/lib/admin-queries";
import { requireRole } from "@/lib/auth";
import { dashboardKpis, plural } from "@/lib/dashboard";
import { formatMoney } from "@/lib/money";
import { can } from "@/lib/permissions";
import { getDashboard, getMonthlySummary, getPurchaseSummary } from "@/lib/queries";
import { MonthlyBars } from "@/components/charts/MonthlyBars";
import type { DashboardStats } from "@/lib/types";

type Show = (key: string) => boolean;

function Cards({ stats, show }: { stats: DashboardStats; show: Show }) {
  const pending = Number(stats.pending_invoices);
  if (!["card_received", "card_outstanding", "card_pending", "card_submitted"].some(show)) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {show("card_received") && <StatCard label="Received" value={formatMoney(stats.total_paid)} icon={IndianRupee} tone="success" hint="On approved invoices" />}
      {show("card_outstanding") && <StatCard label="Outstanding" value={formatMoney(stats.outstanding)} icon={Wallet} tone="danger" hint="Still to be received" />}
      {show("card_pending") && (
        <Link href="/vendor/invoices?status=pending" className="rounded-xl">
          <StatCard label="Awaiting approval" value={formatMoney(stats.pending_amount)} icon={Clock} tone="warning" hint={`${plural(pending, "invoice")} · not in the totals`} />
        </Link>
      )}
      {show("card_submitted") && (
        <Link href="/vendor/invoices" className="rounded-xl">
          <StatCard label="Invoices submitted" value={stats.total_invoices} icon={FileText} tone="primary" hint={plural(Number(stats.rejected_invoices), "rejected invoice")} />
        </Link>
      )}
    </div>
  );
}

function Charts({ stats, show }: { stats: DashboardStats; show: Show }) {
  const kpi = dashboardKpis(stats);
  const counts = { approved: kpi.approvedInvoices, pending: Number(stats.pending_invoices), rejected: Number(stats.rejected_invoices) };
  if (!show("payment_progress") && !show("status_split")) return null;
  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      {show("payment_progress") && <PaymentProgress title="Money received" paid={Number(stats.total_paid)} outstanding={Number(stats.outstanding)} share={kpi.collectedShare} />}
      {show("status_split") && <StatusSplit approvalRate={kpi.approvalRate} counts={counts} />}
    </div>
  );
}

async function SalesByHouse() {
  const byHouse = await getPurchaseSummary("house");
  return (
    <div className="mt-6">
      <RankedBars title="Sales by house" nameLabel="House ID" rows={byHouse?.map((s) => toRankedRow(s, s.house_id!, s.house_code!))} />
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description Vendor dashboard from live data only. Each part is shown unless the super admin switched it
 * off for this role (Dashboard settings); RLS limits every figure to this vendor's invoices.
 */
export default async function VendorDashboard() {
  const [profile, mayView] = await Promise.all([requireRole("vendor"), can("Dashboard", "read")]);
  if (!mayView) return <EmptyState>Your role has no dashboard. Ask the administrator.</EmptyState>;
  const [{ stats, recent }, show, canCreate, canList, monthly] = await Promise.all([getDashboard(), getWidgetFilter(profile, "vendor"), can("Invoices", "create"), can("Invoices", "read"), getMonthlySummary()]);
  const kpi = dashboardKpis(stats);

  return (
    <>
      {show("hero") && (
        <DashboardHero name={profile.full_name} figureLabel="Approved sales" figure={formatMoney(stats.total_purchases)}
          facts={[plural(kpi.approvedInvoices, "approved invoice"), ...(kpi.averageApproved === null ? [] : [`Average ${formatMoney(kpi.averageApproved)} per invoice`])]}>
          {canCreate && <NewInvoiceDrawer size="lg" />}
          {canList && <Button asChild size="lg" variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white">
            <Link href="/vendor/invoices"><FileText aria-hidden />My invoices</Link>
          </Button>}
        </DashboardHero>
      )}
      <Cards stats={stats} show={show} />
      <Charts stats={stats} show={show} />
      {show("monthly_value") && <div className="mt-6"><MonthlyBars title="Approved sales by month" points={monthly} /></div>}
      {show("sales_by_house") && <SalesByHouse />}
      {show("recent_transactions") && (
        <>
          <h2 className="mt-10 mb-4 text-lg font-semibold tracking-tight">Recent transactions</h2>
          <TransactionsTable rows={recent} role="vendor" />
        </>
      )}
    </>
  );
}
