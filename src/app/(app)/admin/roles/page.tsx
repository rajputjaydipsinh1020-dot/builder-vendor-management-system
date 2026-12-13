import { RoleDrawer } from "@/components/admin/RoleDrawer";
import { PageHeader } from "@/components/common";
import { RolesTable } from "@/components/tables/RolesTable";
import { getRbac } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Super admin: roles in a data table with their dashboard type, number of rights and status;
 * add a role (name, status, module × right table) in a drawer, edit / delete from the Action column; "Add role" sits in the table toolbar.
 * The Super Admin role has every right and cannot be changed.
 */
export default async function RolesPage() {
  await requireAccess("admin", "Roles");
  const [{ roles, modules, rights, permissions }, canCreate, canUpdate, canDelete] = await Promise.all([
    getRbac(), can("Roles", "create"), can("Roles", "update"), can("Roles", "delete"),
  ]);
  const activeModules = modules.filter((m) => m.status === "active");
  const activeRights = rights.filter((r) => r.status === "active");
  const granted: Record<string, string[]> = {};
  for (const p of permissions) (granted[p.role_id] ??= []).push(`${p.module_id}:${p.right_id}`);

  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="What each role may do in every module." />
      <RolesTable roles={roles} modules={activeModules} rights={activeRights} granted={granted} canUpdate={canUpdate} canDelete={canDelete}
        action={canCreate && <RoleDrawer modules={activeModules} rights={activeRights} />} />
    </>
  );
}
