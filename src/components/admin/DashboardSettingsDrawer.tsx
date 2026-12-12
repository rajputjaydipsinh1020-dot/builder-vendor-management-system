"use client";
import { LayoutDashboard, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { saveDashboard } from "@/lib/admin-client";
import type { WidgetDef } from "@/lib/dashboard-widgets";
import { FormDrawer } from "../FormDrawer";
import { FormMessage } from "../FormMessage";
import { SubmitButton } from "../SubmitButton";
import { useDrawerForm } from "../use-drawer-form";

type Props = { roleId: string; roleName: string; widgets: WidgetDef[]; enabled: string[] };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "Customise" button + drawer: a checkbox for every KPI card, chart and table of the role's
 * dashboard. Checked parts are shown to every user of that role.
 */
export function DashboardSettingsDrawer({ roleId, roleName, widgets, enabled }: Props) {
  const keys = widgets.map((w) => w.key);
  const { open, setOpen, state, formAction } = useDrawerForm(saveDashboard.bind(null, roleId, keys));
  return (
    <FormDrawer title={`${roleName} dashboard`} description="Choose what the users of this role see on their dashboard."
      icon={<LayoutDashboard />} open={open} onOpenChange={setOpen}
      trigger={<Button variant="outline"><SlidersHorizontal aria-hidden />Customise</Button>}>
      <form action={formAction} className="space-y-5">
        <FormMessage state={state.error ? state : {}} />
        <ul className="grid gap-3 sm:grid-cols-2">
          {widgets.map((widget) => (
            <li key={widget.key} className="flex items-start gap-3 rounded-lg border bg-card p-3">
              <Checkbox id={`w-${roleId}-${widget.key}`} name="widget" value={widget.key} defaultChecked={enabled.includes(widget.key)} className="mt-0.5" />
              <Label htmlFor={`w-${roleId}-${widget.key}`} className="grid gap-0.5 font-medium">
                {widget.label}
                <span className="text-xs font-normal text-muted-foreground">{widget.hint}</span>
              </Label>
            </li>
          ))}
        </ul>
        <div className="sticky -bottom-5 -mx-5 border-t bg-background/95 px-5 py-4 backdrop-blur-sm">
          <SubmitButton className="w-full">Save dashboard</SubmitButton>
        </div>
      </form>
    </FormDrawer>
  );
}
