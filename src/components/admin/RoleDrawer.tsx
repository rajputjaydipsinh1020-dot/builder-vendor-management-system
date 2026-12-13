"use client";
import { ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveRole } from "@/lib/admin-client";
import type { ModuleRow, RightRow, RoleRow } from "@/lib/types";
import { DrawerActions, FormDrawer } from "../FormDrawer";
import { FormMessage } from "../FormMessage";
import { SubmitButton } from "../SubmitButton";
import { useDrawerForm, type DrawerControl } from "../use-drawer-form";
import { PermissionMatrix } from "./PermissionMatrix";
import { StatusRadio } from "./StatusRadio";
import { TriggerButton } from "./TriggerButton";

const KINDS = [
  { value: "builder", label: "Builder dashboard" },
  { value: "vendor", label: "Vendor dashboard" },
  { value: "admin", label: "Admin dashboard" },
];

function KindSelect({ defaultValue }: { defaultValue?: string }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor="role-kind">Dashboard type</Label>
      <Select name="kind" defaultValue={defaultValue} required>
        <SelectTrigger id="role-kind" className="w-full"><SelectValue placeholder="Choose a dashboard" /></SelectTrigger>
        <SelectContent>{KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
      </Select>
      <span className="hint">Decides which dashboard and data the users of this role see. It cannot be changed later.</span>
    </div>
  );
}

type Props = { role?: RoleRow; modules: ModuleRow[]; rights: RightRow[]; granted?: string[] };

type FieldsProps = Props & { granted: string[]; fixed: boolean; value: (name: string, fallback?: string) => string | undefined };

/** Name, dashboard type, status and the modules × rights table (read-only for the Super Admin). */
function RoleFields({ role, modules, rights, granted, fixed, value }: FieldsProps) {
  return (
    <>
        {fixed && <p className="rounded-lg border bg-card p-3 text-sm">The Super Admin always has every right on every module. It is fixed and cannot be changed.</p>}
        <div className="grid gap-2">
          <Label htmlFor="role-name">Role name</Label>
          <Input id="role-name" name="name" required minLength={2} maxLength={50} defaultValue={value("name", role?.name)} readOnly={role?.is_system} disabled={fixed} />
        </div>
        {!role && <KindSelect defaultValue={value("kind")} />}
        {!fixed && <StatusRadio id="role-status" defaultValue={value("status", role?.status)} />}
        <div className="grid gap-2">
          <span className="text-sm leading-none font-medium">Modules and rights</span>
          <PermissionMatrix modules={modules} rights={rights} granted={granted} locked={fixed} />
        </div>
    </>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "Add role" / "Edit" button + drawer: role name, Active / In active radio, and below it
 * every module with its rights in a table. The dashboard type is chosen once, when the role is created.
 */
export function RoleDrawer({ role, modules, rights, granted, control }: Props & { control?: DrawerControl }) {
  const { open, setOpen, state, formAction, value } = useDrawerForm(saveRole.bind(null, role ? role.id : null), control);
  const fixed = !!role && role.is_system && role.kind === "admin"; // Super Admin: all rights, unchangeable
  const text = role
    ? { title: "Edit role", submit: "Save role", edit: `Edit ${role.name}` }
    : { title: "Add role", submit: "Create role", edit: "" };
  return (
    <FormDrawer title={text.title} description="Choose what this role may do in each module."
      icon={<ShieldCheck />} open={open} onOpenChange={setOpen}
      trigger={control ? undefined : <TriggerButton editing={!!role} addLabel="Add role" editLabel={text.edit} />}>
      <form action={formAction} className="flex flex-1 flex-col gap-5">
        <FormMessage state={state.error ? state : {}} />
        <RoleFields role={role} modules={modules} rights={rights} granted={granted ?? []} fixed={fixed} value={value} />
        <DrawerActions>
          {!fixed && <SubmitButton>{text.submit}</SubmitButton>}
        </DrawerActions>
      </form>
    </FormDrawer>
  );
}
