"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api-client";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Email + password login; next = the page to open afterwards (e.g. a scanned house link).
 */
export function LoginForm({ next = "/", notice }: { next?: string; notice?: string }) {
  // state = what the API returned (for example an error message)
  const [state, formAction] = useActionState(login, {});

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state.error || state.success ? state : { error: notice }} />
      <input type="hidden" name="next" value={next} />
      <div className="grid gap-2">
        <Label htmlFor="login-email">Email</Label>
        <Input id="login-email" type="email" name="email" autoComplete="email" required defaultValue={state.values?.email} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="login-password">Password</Label>
        <Input id="login-password" type="password" name="password" autoComplete="current-password" required />
      </div>
      <SubmitButton className="w-full" pendingText="Logging in…">Log in</SubmitButton>
      <p className="border-t pt-5 text-center text-sm text-muted-foreground">
        New here? <Link className="link" href="/register">Create an account</Link>
      </p>
    </form>
  );
}
