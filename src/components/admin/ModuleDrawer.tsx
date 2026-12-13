"use client";
import { Puzzle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveModule } from "@/lib/admin-client";
import type { ModuleRow } from "@/lib/types";
import { DrawerActions, FormDrawer } from "../FormDrawer";
import { FormMessage } from "../FormMessage";
import { SubmitButton } from "../SubmitButton";
import { useDrawerForm, type DrawerControl } from "../use-drawer-form";
import { StatusRadio } from "./StatusRadio";
import { TriggerButton } from "./TriggerButton";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "Add module" / "Edit" button + drawer with the module name and status.
 */
export function ModuleDrawer({ module, control }: { module?: ModuleRow; control?: DrawerControl }) {
  const { open, setOpen, state, formAction, value } = useDrawerForm(saveModule.bind(null, module ? module.id : null), control);

  return (
    <FormDrawer title={module ? "Edit module" : "Add module"} description="A module is an area of the app that rights are given on."
      icon={<Puzzle />} open={open} onOpenChange={setOpen}
      trigger={control ? undefined : <TriggerButton editing={!!module} addLabel="Add module" editLabel={`Edit ${module ? module.name : ""}`} />}>
      <form action={formAction} className="flex flex-1 flex-col gap-5">
        <FormMessage state={state.error ? state : {}} />
        <div className="grid gap-2">
          <Label htmlFor="module-name">Module name</Label>
          <Input id="module-name" name="name" required minLength={2} maxLength={50} defaultValue={value("name", module?.name)} />
        </div>
        <StatusRadio id="module-status" defaultValue={value("status", module?.status)} />
        <DrawerActions><SubmitButton>{module ? "Save module" : "Add module"}</SubmitButton></DrawerActions>
      </form>
    </FormDrawer>
  );
}
