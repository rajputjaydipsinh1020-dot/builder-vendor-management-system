import { UserDrawer } from "@/components/admin/UserDrawer";
import { PageHeader } from "@/components/common";
import { UsersTable } from "@/components/tables/UsersTable";
import { getRbac, getUsers } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Super admin: all user accounts in a data table (search, sort, pages). "Add user" needs
 * Users: create (table toolbar); the row menu (edit, reset password) needs Users: update.
 */
export default async function UsersPage() {
  await requireAccess("admin", "Users");
  const [users, { roles }, canCreate, canUpdate] = await Promise.all([getUsers(), getRbac(), can("Users", "create"), can("Users", "update")]);
  const activeRoles = roles.filter((r) => r.status === "active");

  return (
    <>
      <PageHeader title="Users" subtitle="Create accounts and choose the role of each person." />
      <UsersTable users={users} roles={activeRoles} canUpdate={canUpdate} action={canCreate && <UserDrawer roles={activeRoles} />} />
    </>
  );
}
