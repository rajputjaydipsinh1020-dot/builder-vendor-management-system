"use client";
import { CircleCheck, Circle } from "lucide-react";
import { useActionState, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePassword } from "@/lib/admin-client";
import { PASSWORD_RULES } from "@/lib/password-rules";
import { cn } from "@/lib/utils";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

/** Live checklist: each rule turns green as the typed password meets it. */
export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="grid gap-1.5 text-sm" aria-label="Password rules">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        const Icon = ok ? CircleCheck : Circle;
        return (
          <li key={rule.id} className={cn("flex items-center gap-2", ok ? "text-success-ink" : "text-muted-foreground")}>
            <Icon className="size-4 shrink-0" aria-hidden />
            {rule.label}<span className="sr-only">{ok ? " – done" : " – not yet"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description New password + confirm with a live rule checklist; the first-login page for accounts
 * created by the super admin. Success sends the user to their dashboard.
 */
export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePassword, {});
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-2">
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" type="password" name="password" autoComplete="new-password" required maxLength={15}
          value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="password-rules" />
      </div>
      <div id="password-rules"><PasswordChecklist password={password} /></div>
      <div className="grid gap-2">
        <Label htmlFor="confirm-password">Confirm password</Label>
        <Input id="confirm-password" type="password" name="confirm" autoComplete="new-password" required maxLength={15}
          value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={mismatch} />
        {mismatch && <span role="alert" className="text-xs text-danger-ink">The two passwords do not match.</span>}
      </div>
      <SubmitButton className="w-full" pendingText="Saving…">Save new password</SubmitButton>
    </form>
  );
}
