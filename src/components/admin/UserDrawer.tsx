"use client";
import { UserPlus, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveUser } from "@/lib/admin-client";
import { avatarUrl } from "@/lib/supabase/client";
import type { RoleRow, UserRow } from "@/lib/types";
import { FormDrawer } from "../FormDrawer";
import { FormMessage } from "../FormMessage";
import { SubmitButton } from "../SubmitButton";
import { useDrawerForm } from "../use-drawer-form";
import { DoneNotice } from "./DoneNotice";
import { AvatarPicker } from "./AvatarPicker";
import { PasswordField } from "./PasswordField";
import { StatusRadio } from "./StatusRadio";
import { TriggerButton } from "./TriggerButton";

type Fields = { user?: UserRow; roles: RoleRow[]; value: (key: string, saved?: string | null) => string | undefined };

function UserFields({ user, roles, value }: Fields) {
  return (
    <>
      <AvatarPicker current={avatarUrl(user ? user.avatar_path : null)} name="" />
      <input type="hidden" name="currentAvatar" value={user ? (user.avatar_path ?? "") : ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="user-name">Full name</Label>
          <Input id="user-name" name="fullName" required minLength={2} maxLength={100} defaultValue={value("fullName", user?.full_name)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-company">Company (optional)</Label>
          <Input id="user-company" name="companyName" maxLength={120} defaultValue={value("companyName", user?.company_name)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-email">Email</Label>
          <Input id="user-email" name="email" type="email" required autoComplete="off" readOnly={!!user} defaultValue={value("email", user?.email)} />
          {user && <span className="hint">The email cannot be changed.</span>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-role">Role</Label>
          <Select name="roleId" defaultValue={value("roleId", user?.role_id)} required>
            <SelectTrigger id="user-role" className="w-full"><SelectValue placeholder="Choose a role" /></SelectTrigger>
            <SelectContent>{roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <StatusRadio id="user-status" defaultValue={value("status", user?.status)} />
    </>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "Add user" / "Edit" button + drawer: name, company, email, role, status, profile image and
 * (new users only) a temporary password. The new user gets a welcome email and must change the password.
 */
export function UserDrawer({ user, roles }: { user?: UserRow; roles: RoleRow[] }) {
  const { open, setOpen, state, formAction, value, notice } = useDrawerForm(saveUser.bind(null, user ? user.id : null), true);
  const text = user
    ? { title: "Edit user", submit: "Save user", edit: `Edit ${user.full_name}` }
    : { title: "Add user", submit: "Create user and send email", edit: "" };
  return (
    <FormDrawer title={text.title} description={user ? user.email : "They will get an email with their login details."}
      icon={user ? <UserRound /> : <UserPlus />} open={open} onOpenChange={setOpen}
      trigger={<TriggerButton editing={!!user} addLabel="Add user" editLabel={text.edit} />}>
      {notice ? <DoneNotice message={notice} onDone={() => setOpen(false)} /> : (
      <form action={formAction} className="space-y-5">
        <FormMessage state={state.error ? state : {}} />
        <UserFields user={user} roles={roles} value={value} />
        {!user && <PasswordField id="user-password" label="Temporary password" />}
        <div className="sticky -bottom-5 -mx-5 border-t bg-background/95 px-5 py-4 backdrop-blur-sm">
          <SubmitButton className="w-full">{text.submit}</SubmitButton>
        </div>
      </form>
      )}
    </FormDrawer>
  );
}
