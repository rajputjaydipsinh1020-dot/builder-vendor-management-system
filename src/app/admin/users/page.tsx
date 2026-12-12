import { Users } from "lucide-react";
import { ResetPasswordDrawer } from "@/components/admin/ResetPasswordDrawer";
import { UserDrawer } from "@/components/admin/UserDrawer";
import { ActiveBadge, EmptyState, PageHeader, Td, Th } from "@/components/common";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { getRbac, getUsers } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";
import { avatarUrl } from "@/lib/supabase/client";
import type { UserRow } from "@/lib/types";

function UserCell({ user }: { user: UserRow }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-9">
        <AvatarImage src={avatarUrl(user.avatar_path) ?? undefined} alt="" />
        <AvatarFallback className="bg-primary-soft text-primary-ink uppercase">{user.full_name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate font-medium">{user.full_name}</p>
        {user.company_name && <p className="truncate text-xs text-muted-foreground">{user.company_name}</p>}
      </div>
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Super admin: all user accounts with role and status; add and edit in a drawer, reset a password.
 */
export default async function UsersPage() {
  await requireAccess("admin", "Users");
  const [users, { roles }, canCreate, canUpdate] = await Promise.all([getUsers(), getRbac(), can("Users", "create"), can("Users", "update")]);
  const activeRoles = roles.filter((r) => r.status === "active");

  return (
    <>
      <PageHeader title="Users" subtitle="Create accounts and choose the role of each person.">
        {canCreate && <UserDrawer roles={activeRoles} />}
      </PageHeader>
      {users.length === 0 ? <EmptyState icon={Users}>No users yet.</EmptyState> : (
        <Card className="gap-0 overflow-x-auto py-0">
          <Table>
            <TableHeader>
              <TableRow><Th>User</Th><Th>Email</Th><Th>Role</Th><Th>Status</Th>{canUpdate && <Th className="text-right">Actions</Th>}</TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <Td><UserCell user={user} /></Td>
                  <Td>{user.email}</Td>
                  <Td>{user.role_name}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1.5">
                      <ActiveBadge status={user.status} />
                      {user.must_change_password && <Badge variant="outline" className="h-6 border-warning/40 bg-warning-soft text-warning-ink">Password change pending</Badge>}
                    </div>
                  </Td>
                  {canUpdate && <Td className="text-right"><div className="flex justify-end gap-1"><UserDrawer user={user} roles={roles} /><ResetPasswordDrawer user={user} /></div></Td>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
