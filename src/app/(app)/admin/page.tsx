import { AdminCards } from "@/components/admin/AdminCards";
import { CountBars } from "@/components/charts/CountBars";
import { MonthlyBars } from "@/components/charts/MonthlyBars";
import { EmptyState, PageHeader, Td, Th } from "@/components/common";
import { PaymentProgress, StatusSplit } from "@/components/DashboardCharts";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { getRbac, getUsers, getWidgetFilter } from "@/lib/admin-queries";
import { requireRole } from "@/lib/auth";
import { dashboardKpis } from "@/lib/dashboard";
import { formatDate } from "@/lib/money";
import { can } from "@/lib/permissions";
import { getDashboard, getMonthlySummary } from "@/lib/queries";
import type { UserRow } from "@/lib/types";

function NewestUsers({ users }: { users: UserRow[] }) {
  return (
    <>
      <h2 className="mt-10 mb-4 text-lg font-semibold tracking-tight">Newest users</h2>
      <Card className="gap-0 overflow-x-auto py-0">
        <Table>
          <TableHeader><TableRow><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Created</Th></TableRow></TableHeader>
          <TableBody>
            {users.slice(0, 5).map((u) => (
              <TableRow key={u.id}><Td className="font-medium">{u.full_name}</Td><Td>{u.email}</Td><Td>{u.role_name}</Td><Td>{formatDate(u.created_at)}</Td></TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}

/** Users per role name (custom roles too), with how many of them are inactive. */
function usersByRole(users: UserRow[]) {
  const map = new Map<string, { count: number; inactive: number }>();
  for (const u of users) {
    const row = map.get(u.role_name) ?? { count: 0, inactive: 0 };
    row.count += 1;
    if (u.status === "inactive") row.inactive += 1;
    map.set(u.role_name, row);
  }
  return [...map].map(([label, r]) => ({ label, count: r.count, hint: r.inactive ? `${r.inactive} inactive` : undefined }));
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Super admin dashboard from live data: KPI cards for people (users, builders, vendors, roles)
 * and for the whole business (houses, invoices, approved value, outstanding), charts (users by role,
 * invoices by status, approved value by month, payment progress) and the newest users. Every part can be
 * switched off in Dashboard settings.
 */
export default async function AdminDashboard() {
  const [profile, mayView] = await Promise.all([requireRole("admin"), can("Dashboard", "read")]);
  if (!mayView) return <EmptyState>Your role has no dashboard.</EmptyState>;
  const [users, { roles }, show, { stats }, monthly] = await Promise.all([
    getUsers(), getRbac(), getWidgetFilter(profile), getDashboard(), getMonthlySummary(),
  ]);
  const kpi = dashboardKpis(stats);
  const counts = { approved: kpi.approvedInvoices, pending: Number(stats.pending_invoices), rejected: Number(stats.rejected_invoices) };

  return (
    <>
      <PageHeader title={`Welcome back, ${profile.full_name.split(" ")[0]}`} subtitle="Everything happening across builders, vendors and accounts." />
      <AdminCards users={users} roles={roles} stats={stats} show={show} />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {show("monthly_value") && <MonthlyBars points={monthly} />}
        {show("users_by_role") && <CountBars title="Users by role" subtitle={`${users.length} accounts`} rows={usersByRole(users)} />}
        {show("status_split") && <StatusSplit counts={counts} approvalRate={kpi.approvalRate} />}
        {show("payment_progress") && <PaymentProgress title="Payment progress" paid={Number(stats.total_paid)} outstanding={Number(stats.outstanding)} share={kpi.collectedShare} />}
      </div>
      {show("recent_users") && users.length > 0 && <NewestUsers users={users} />}
    </>
  );
}
