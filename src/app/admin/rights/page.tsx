import { KeyRound } from "lucide-react";
import { DeleteAction } from "@/components/admin/DeleteAction";
import { RightDrawer } from "@/components/admin/RightDrawer";
import { ActiveBadge, EmptyState, PageHeader, Td, Th } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { getRbac } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";
import { ACTION_MAP } from "@/lib/rbac";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Super admin: the rights (create, read, update, delete, …) with their URL and status;
 * add and edit in a drawer, delete.
 */
export default async function RightsPage() {
  await requireAccess("admin", "Rights");
  const [{ rights }, canCreate, canUpdate, canDelete] = await Promise.all([getRbac(), can("Rights", "create"), can("Rights", "update"), can("Rights", "delete")]);

  return (
    <>
      <PageHeader title="Rights" subtitle="What can be done on a module. Roles are given rights in the Roles screen.">
        {canCreate && <RightDrawer />}
      </PageHeader>
      {rights.length === 0 ? <EmptyState icon={KeyRound}>No rights yet.</EmptyState> : (
        <Card className="gap-0 overflow-x-auto py-0">
          <Table>
            <TableHeader><TableRow><Th>Right</Th><Th>URL</Th><Th>Status</Th><Th className="text-right">Actions</Th></TableRow></TableHeader>
            <TableBody>
              {rights.map((right) => (
                <TableRow key={right.id}>
                  <Td className="font-medium capitalize">{right.name}</Td>
                  <Td className="code">{right.url}</Td>
                  <Td><ActiveBadge status={right.status} /></Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      {canUpdate && <RightDrawer right={right} />}
                      {canDelete && <DeleteAction entity="right" id={right.id} label={right.name} />}
                    </div>
                  </Td>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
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
