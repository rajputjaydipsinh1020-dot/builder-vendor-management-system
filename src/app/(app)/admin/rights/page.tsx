import { RightDrawer } from "@/components/admin/RightDrawer";
import { PageHeader, Td, Th } from "@/components/common";
import { RightsTable } from "@/components/tables/RightsTable";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { getRbac } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";
import { ACTION_MAP } from "@/lib/rbac";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Super admin: the rights (create, read, update, delete, …) with their URL and status;
 * add and edit in a drawer, delete.
 */
export default async function RightsPage() {
  await requireAccess("admin", "Rights");
  const [{ rights }, canCreate, canUpdate, canDelete] = await Promise.all([getRbac(), can("Rights", "create"), can("Rights", "update"), can("Rights", "delete")]);

  return (
    <>
      <PageHeader title="Rights" subtitle="What can be done on a module. Roles are given rights in the Roles screen." />
      <RightsTable rights={rights} canUpdate={canUpdate} canDelete={canDelete} action={canCreate && <RightDrawer />} />
      <h2 className="mt-10 mb-1 text-lg font-semibold tracking-tight">What each right controls</h2>
      <p className="mb-4 text-sm text-muted-foreground">A role without a right gets no menu item or button for it, and the server refuses the action.</p>
      <Card className="gap-0 overflow-x-auto py-0">
        <Table>
          <TableHeader><TableRow><Th>Module</Th><Th>Right</Th><Th>Controls</Th></TableRow></TableHeader>
          <TableBody>
            {ACTION_MAP.map((a) => (
              <TableRow key={`${a.module}:${a.right}`}>
                <Td className="font-medium">{a.module}</Td><Td className="capitalize">{a.right}</Td><Td className="whitespace-normal">{a.controls}</Td>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
