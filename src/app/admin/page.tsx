import { ShieldCheck, UserCheck, Users } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader, StatCard, Td, Th } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { getRbac, getUsers, getWidgetFilter } from "@/lib/admin-queries";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/money";
import { can } from "@/lib/permissions";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Super admin dashboard from live data: number of users, active users, roles, and the newest
 * accounts. Parts can be switched off in Dashboard settings like any other role's dashboard.
 */
export default async function AdminDashboard() {
  const profile = await requireRole("admin");
  if (!(await can("Dashboard", "read"))) return <EmptyState>Your role has no dashboard.</EmptyState>;
  const [users, { roles }, show] = await Promise.all([getUsers(), getRbac(), getWidgetFilter(profile)]);

  return (
    <>
      <PageHeader title={`Welcome back, ${profile.full_name.split(" ")[0]}`} subtitle="Manage accounts, roles and what each role can see." />
      <div className="grid gap-4 sm:grid-cols-3">
        {show("card_users") && <Link href="/admin/users" className="rounded-xl"><StatCard label="Users" value={users.length} icon={Users} tone="primary" hint="All accounts" /></Link>}
        {show("card_active") && <StatCard label="Active users" value={users.filter((u) => u.status === "active").length} icon={UserCheck} tone="success" hint="Can log in" />}
        {show("card_roles") && <Link href="/admin/roles" className="rounded-xl"><StatCard label="Roles" value={roles.length} icon={ShieldCheck} tone="warning" hint="System and custom" /></Link>}
      </div>
      {show("recent_users") && (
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
      )}
    </>
  );
}
