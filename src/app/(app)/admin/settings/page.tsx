import { LayoutDashboard } from "lucide-react";
import { DashboardSettingsDrawer } from "@/components/admin/DashboardSettingsDrawer";
import { ActiveBadge, PageHeader } from "@/components/common";
import { Card } from "@/components/ui/card";
import { getRbac, getWidgets } from "@/lib/admin-queries";
import { WIDGETS, enabledWidgets } from "@/lib/dashboard-widgets";
import { can, requireAccess } from "@/lib/permissions";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Dashboard settings (sidebar, bottom): one card per role with how many dashboard parts it
 * shows, and a drawer to choose them. Read-only without the Settings "update" right.
 */
export default async function SettingsPage() {
  await requireAccess("admin", "Settings");
  const [{ roles }, widgets, canUpdate] = await Promise.all([getRbac(), getWidgets(), can("Settings", "update")]);

  return (
    <>
      <PageHeader title="Dashboard settings" subtitle="Choose the KPIs, charts and tables each role sees on its dashboard." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => {
          const defs = WIDGETS[role.kind];
          const on = enabledWidgets(role.kind, widgets.filter((w) => w.role_id === role.id));
          return (
            <Card key={role.id} className="gap-4 px-5 py-5">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink"><LayoutDashboard className="size-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{role.name}</p>
                  <p className="text-sm text-muted-foreground capitalize">{role.kind} dashboard</p>
                </div>
                <ActiveBadge status={role.status} />
              </div>
              <p className="text-sm">{on.size} of {defs.length} parts shown</p>
              {canUpdate && <DashboardSettingsDrawer roleId={role.id} roleName={role.name} widgets={defs} enabled={[...on]} />}
            </Card>
          );
        })}
      </div>
    </>
  );
}
