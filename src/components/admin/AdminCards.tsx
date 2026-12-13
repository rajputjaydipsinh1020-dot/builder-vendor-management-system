import { Building2, FileText, HardHat, IndianRupee, ShieldCheck, Truck, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { StatCard } from "@/components/common";
import { plural } from "@/lib/dashboard";
import { formatMoney } from "@/lib/money";
import type { DashboardStats, RoleRow, UserRow } from "@/lib/types";

type Show = (key: string) => boolean;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Super admin KPI cards in two rows: people (users, builders, vendors, roles) and business
 * (houses, invoices, approved value, outstanding) — the business figures cover every builder and vendor.
 */
export function AdminCards({ users, roles, stats, show }: { users: UserRow[]; roles: RoleRow[]; stats: DashboardStats; show: Show }) {
  const count = (kind: string) => users.filter((u) => u.kind === kind).length;
  const active = users.filter((u) => u.status === "active").length;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {show("card_users") && <Link href="/admin/users" className="rounded-xl"><StatCard label="Users" value={users.length} icon={Users} tone="primary" hint={`${active} active · ${users.length - active} inactive`} /></Link>}
      {show("card_builders") && <StatCard label="Builders" value={count("builder")} icon={HardHat} tone="info" hint="Builder accounts" />}
      {show("card_vendors") && <StatCard label="Vendors" value={count("vendor")} icon={Truck} tone="success" hint="Vendor accounts" />}
      {show("card_roles") && <Link href="/admin/roles" className="rounded-xl"><StatCard label="Roles" value={roles.length} icon={ShieldCheck} tone="warning" hint={`${roles.filter((r) => !r.is_system).length} custom`} /></Link>}
      {show("card_houses") && <StatCard label="Houses" value={Number(stats.total_houses)} icon={Building2} tone="primary" hint="All builders" />}
      {show("card_invoices") && <StatCard label="Invoices" value={Number(stats.total_invoices)} icon={FileText} tone="info" hint={`${plural(Number(stats.pending_invoices), "invoice")} awaiting approval`} />}
      {show("card_approved") && <StatCard label="Approved value" value={formatMoney(stats.total_purchases)} icon={IndianRupee} tone="success" hint={`${formatMoney(stats.total_paid)} paid`} />}
      {show("card_outstanding") && <StatCard label="Outstanding" value={formatMoney(stats.outstanding)} icon={Wallet} tone="danger" hint="On approved invoices" />}
    </div>
  );
}
