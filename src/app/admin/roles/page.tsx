import { ShieldCheck } from "lucide-react";
import { DeleteAction } from "@/components/admin/DeleteAction";
import { RoleDrawer } from "@/components/admin/RoleDrawer";
import { ActiveBadge, EmptyState, PageHeader, Td, Th } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { getRbac } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Super admin: roles with their dashboard type, status and number of rights; add / edit a
 * role (name, status, module-by-right table) in a drawer, delete a custom role.
 */
export default async function RolesPage() {
  await requireAccess("admin", "Roles");
  const [{ roles, modules, rights, permissions }, canCreate, canUpdate, canDelete] = await Promise.all([
    getRbac(), can("Roles", "create"), can("Roles", "update"), can("Roles", "delete"),
  ]);
  const activeModules = modules.filter((m) => m.status === "active");
  const activeRights = rights.filter((r) => r.status === "active");
  const grantedOf = (roleId: string) => permissions.filter((p) => p.role_id === roleId).map((p) => `${p.module_id}:${p.right_id}`);

  return (
    <>
      <PageHeader title="Roles" subtitle="What each role may do in every module.">
        {canCreate && <RoleDrawer modules={activeModules} rights={activeRights} />}
      </PageHeader>
      {roles.length === 0 ? <EmptyState icon={ShieldCheck}>No roles yet.</EmptyState> : (
        <Card className="gap-0 overflow-x-auto py-0">
          <Table>
            <TableHeader>
              <TableRow><Th>Role</Th><Th>Dashboard</Th><Th>Rights given</Th><Th>Status</Th>{(canUpdate || canDelete) && <Th className="text-right">Actions</Th>}</TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <Td className="font-medium">{role.name}{role.is_system && <Badge variant="secondary" className="ml-2">System</Badge>}</Td>
                  <Td className="capitalize">{role.kind}</Td>
                  <Td className="num">{grantedOf(role.id).length}</Td>
                  <Td><ActiveBadge status={role.status} /></Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      {canUpdate && <RoleDrawer role={role} modules={activeModules} rights={activeRights} granted={grantedOf(role.id)} />}
                      {canDelete && !role.is_system && <DeleteAction entity="role" id={role.id} label={role.name} />}
                    </div>
                  </Td>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
