"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/lib/api-client";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Email field that asks for a password reset link; the answer is the same for every email.
 */
export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(forgotPassword, {});
  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-2">
        <Label htmlFor="forgot-email">Email</Label>
        <Input id="forgot-email" type="email" name="email" autoComplete="email" required defaultValue={state.values?.email} />
      </div>
      <SubmitButton className="w-full" pendingText="Sending…">Send reset link</SubmitButton>
      <p className="border-t pt-5 text-center text-sm text-muted-foreground">
        Remembered it? <Link className="link" href="/login">Back to log in</Link>
      </p>
    </form>
  );
}
