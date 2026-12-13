"use client";
import { KeyRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveRight } from "@/lib/admin-client";
import { RIGHT_NAMES } from "@/lib/rbac";
import type { RightRow } from "@/lib/types";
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
 * @description "Add right" / "Edit" button + drawer: predefined right name (dropdown), URL, status.
 */
export function RightDrawer({ right, control }: { right?: RightRow; control?: DrawerControl }) {
  const { open, setOpen, state, formAction, value } = useDrawerForm(saveRight.bind(null, right ? right.id : null), control);

  return (
    <FormDrawer title={right ? "Edit right" : "Add right"} description="What a role may do on a module, and the page it applies to."
      icon={<KeyRound />} open={open} onOpenChange={setOpen}
      trigger={control ? undefined : <TriggerButton editing={!!right} addLabel="Add right" editLabel={`Edit ${right ? right.name : ""}`} />}>
      <form action={formAction} className="flex flex-1 flex-col gap-5">
        <FormMessage state={state.error ? state : {}} />
        <div className="grid gap-2">
          <Label htmlFor="right-name">Right name</Label>
          <Select name="name" defaultValue={value("name", right?.name)} required>
            <SelectTrigger id="right-name" className="w-full capitalize"><SelectValue placeholder="Choose a right" /></SelectTrigger>
            <SelectContent>
              {RIGHT_NAMES.map((name) => <SelectItem key={name} value={name} className="capitalize">{name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="right-url">URL</Label>
          <Input id="right-url" name="url" required maxLength={120} placeholder="/houses/new" className="font-mono" defaultValue={value("url", right?.url)} />
          <span className="hint">The page or path this right applies to. It must start with /.</span>
        </div>
        <StatusRadio id="right-status" defaultValue={value("status", right?.status)} />
        <DrawerActions><SubmitButton>{right ? "Save right" : "Add right"}</SubmitButton></DrawerActions>
      </form>
    </FormDrawer>
  );
}
