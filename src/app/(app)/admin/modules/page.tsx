import { ModuleDrawer } from "@/components/admin/ModuleDrawer";
import { PageHeader } from "@/components/common";
import { ModulesTable } from "@/components/tables/ModulesTable";
import { getRbac } from "@/lib/admin-queries";
import { can, requireAccess } from "@/lib/permissions";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Super admin: the modules (areas of the app) in a data table; add in a drawer, edit and
 * delete from the Action column (each only with its right).
 */
export default async function ModulesPage() {
  await requireAccess("admin", "Modules");
  const [{ modules }, canCreate, canUpdate, canDelete] = await Promise.all([getRbac(), can("Modules", "create"), can("Modules", "update"), can("Modules", "delete")]);
  return (
    <>
      <PageHeader title="Modules" subtitle="Areas of the app that rights are given on." />
      <ModulesTable modules={modules} canUpdate={canUpdate} canDelete={canDelete} action={canCreate && <ModuleDrawer />} />
    </>
  );
}
