import { Puzzle } from "lucide-react";
import { DeleteAction } from "@/components/admin/DeleteAction";
import { ModuleDrawer } from "@/components/admin/ModuleDrawer";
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
 * @description Super admin: the modules (areas of the app) with their status; add and edit in a drawer,
 * delete a module that is not a system module.
 */
export default async function ModulesPage() {
  await requireAccess("admin", "Modules");
  const [{ modules }, canCreate, canUpdate, canDelete] = await Promise.all([getRbac(), can("Modules", "create"), can("Modules", "update"), can("Modules", "delete")]);

  return (
    <>
      <PageHeader title="Modules" subtitle="The areas of the app that rights are given on.">
        {canCreate && <ModuleDrawer />}
      </PageHeader>
      {modules.length === 0 ? <EmptyState icon={Puzzle}>No modules yet.</EmptyState> : (
        <Card className="gap-0 overflow-x-auto py-0">
          <Table>
            <TableHeader><TableRow><Th>Module</Th><Th>Status</Th><Th className="text-right">Actions</Th></TableRow></TableHeader>
            <TableBody>
              {modules.map((module) => (
                <TableRow key={module.id}>
                  <Td className="font-medium">{module.name}{module.is_system && <Badge variant="secondary" className="ml-2">System</Badge>}</Td>
                  <Td><ActiveBadge status={module.status} /></Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      {canUpdate && <ModuleDrawer module={module} />}
                      {canDelete && !module.is_system && <DeleteAction entity="module" id={module.id} label={module.name} />}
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
