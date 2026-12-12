"use client";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resetPassword } from "@/lib/admin-client";
import type { UserRow } from "@/lib/types";
import { FormDrawer } from "../FormDrawer";
import { FormMessage } from "../FormMessage";
import { SubmitButton } from "../SubmitButton";
import { useDrawerForm } from "../use-drawer-form";
import { DoneNotice } from "./DoneNotice";
import { PasswordField } from "./PasswordField";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "Reset password" drawer: a new temporary password for a user, emailed to them; they
 * must choose their own at the next login.
 */
export function ResetPasswordDrawer({ user }: { user: UserRow }) {
  const { open, setOpen, state, formAction, notice } = useDrawerForm(resetPassword.bind(null, user.id), true);
  return (
    <FormDrawer title="Reset password" description={`${user.full_name} · ${user.email}`} icon={<KeyRound />}
      open={open} onOpenChange={setOpen}
      trigger={<Button variant="ghost" size="icon" aria-label={`Reset password of ${user.full_name}`}><KeyRound aria-hidden /></Button>}>
      {notice ? <DoneNotice message={notice} onDone={() => setOpen(false)} /> : (
      <form action={formAction} className="space-y-5">
        <FormMessage state={state.error ? state : {}} />
        <PasswordField id="reset-password" label="New temporary password" />
        <p className="text-sm text-muted-foreground">The user must change this password the next time they log in.</p>
        <SubmitButton className="w-full">Reset and send email</SubmitButton>
      </form>
      )}
    </FormDrawer>
  );
}
