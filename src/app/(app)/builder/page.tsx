import { Building2, ClipboardCheck, Clock, IndianRupee, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState, StatCard } from "@/components/common";
import { PaymentProgress, StatusSplit } from "@/components/DashboardCharts";
import { DashboardHero } from "@/components/DashboardHero";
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
  if (!["card_paid", "card_outstanding", "card_pending", "card_houses"].some(show)) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {show("card_paid") && <StatCard label="Total paid" value={formatMoney(stats.total_paid)} icon={IndianRupee} tone="success" hint="On approved invoices" />}
      {show("card_outstanding") && <StatCard label="Outstanding balance" value={formatMoney(stats.outstanding)} icon={Wallet} tone="danger" hint="Still to be paid" />}
      {show("card_pending") && (
        <Link href="/builder/invoices?status=pending" className="rounded-xl">
          <StatCard label="Awaiting approval" value={formatMoney(stats.pending_amount)} icon={Clock} tone="warning" hint={`${plural(pending, "invoice")} · not in the totals`} />
        </Link>
      )}
      {show("card_houses") && (
        <Link href="/builder/houses" className="rounded-xl">
          <StatCard label="Houses" value={stats.total_houses} icon={Building2} tone="primary" hint={`${plural(Number(stats.total_invoices), "invoice")} received`} />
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
      {show("payment_progress") && <PaymentProgress title="Payment progress" paid={Number(stats.total_paid)} outstanding={Number(stats.outstanding)} share={kpi.collectedShare} />}
      {show("status_split") && <StatusSplit approvalRate={kpi.approvalRate} counts={counts} />}
    </div>
  );
}

async function Ranked({ show }: { show: Show }) {
  const [byHouse, byVendor] = await Promise.all([
    show("top_houses") ? getPurchaseSummary("house") : null,
    show("top_vendors") ? getPurchaseSummary("vendor") : null,
  ]);
  if (!show("top_houses") && !show("top_vendors")) return null;
  const vendorHref = (name?: string) => `/builder/invoices?q=${encodeURIComponent(name ?? "")}`;
  return (
    <div className="mt-6 grid gap-4 xl:grid-cols-2">
      {show("top_houses") && <RankedBars title="Top houses" nameLabel="House ID" rows={byHouse?.map((s) => toRankedRow(s, s.house_id!, s.house_code!, `/builder/houses/${s.house_id}`))} />}
      {show("top_vendors") && <RankedBars title="Top vendors" nameLabel="Vendor" rows={byVendor?.map((s) => toRankedRow(s, s.vendor_id!, s.vendor_name ?? "Vendor", vendorHref(s.vendor_name)))} />}
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description Builder dashboard from live data only. Each part (banner, KPI cards, charts, ranked bars,
 * recent transactions) is shown unless the super admin switched it off for this role (Dashboard settings).
 */
export default async function BuilderDashboard() {
  const [profile, mayView] = await Promise.all([requireRole("builder"), can("Dashboard", "read")]);
  if (!mayView) return <EmptyState>Your role has no dashboard. Ask the administrator.</EmptyState>;
  const [{ stats, recent }, show, canAdd, canReview, monthly] = await Promise.all([getDashboard(), getWidgetFilter(profile, "builder"), can("Houses", "create"), can("Invoices", "read"), getMonthlySummary()]);
  const kpi = dashboardKpis(stats);

  return (
    <>
      {show("hero") && (
        <DashboardHero name={profile.full_name} figureLabel="Approved purchases" figure={formatMoney(stats.total_purchases)}
          facts={[plural(kpi.approvedInvoices, "approved invoice"), ...(kpi.averageApproved === null ? [] : [`Average ${formatMoney(kpi.averageApproved)} per invoice`])]}>
          {canAdd && <Button asChild size="lg"><Link href="/builder/houses?new=1"><Plus aria-hidden />Add house</Link></Button>}
          {canReview && <Button asChild size="lg" variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white">
            <Link href="/builder/invoices?status=pending"><ClipboardCheck aria-hidden />Review pending ({Number(stats.pending_invoices)})</Link>
          </Button>}
        </DashboardHero>
      )}
      <Cards stats={stats} show={show} />
      <Charts stats={stats} show={show} />
      {show("monthly_value") && <div className="mt-6"><MonthlyBars title="Approved value by month" points={monthly} /></div>}
      <Ranked show={show} />
      {show("recent_transactions") && (
        <>
          <h2 className="mt-10 mb-4 text-lg font-semibold tracking-tight">Recent transactions</h2>
          <TransactionsTable rows={recent} role="builder" />
        </>
      )}
    </>
  );
}
