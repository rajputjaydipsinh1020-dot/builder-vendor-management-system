"use client";
import { KeyRound } from "lucide-react";
import { resetPassword } from "@/lib/admin-client";
import type { UserRow } from "@/lib/types";
import { DrawerActions, FormDrawer } from "../FormDrawer";
import { FormMessage } from "../FormMessage";
import { SubmitButton } from "../SubmitButton";
import { useDrawerForm, type DrawerControl } from "../use-drawer-form";
import { PasswordField } from "./PasswordField";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "Reset password" drawer: a new temporary password for a user, emailed to them; they
 * must choose their own at the next login.
 */
export function ResetPasswordDrawer({ user, control }: { user: UserRow; control: DrawerControl }) {
  const { open, setOpen, state, formAction } = useDrawerForm(resetPassword.bind(null, user.id), control);
  return (
    <FormDrawer title="Reset password" description={`${user.full_name} · ${user.email}`} icon={<KeyRound />}
      open={open} onOpenChange={setOpen}>
      <form action={formAction} className="flex flex-1 flex-col gap-5">
        <FormMessage state={state.error ? state : {}} />
        <PasswordField id="reset-password" label="New temporary password" />
        <p className="text-sm text-muted-foreground">The user must change this password the next time they log in.</p>
        <DrawerActions><SubmitButton>Reset and send email</SubmitButton></DrawerActions>
      </form>
    </FormDrawer>
  );
}
