"use client";
import { Building2, Truck } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { register } from "@/lib/api-client";
import { FormMessage } from "./FormMessage";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";

const ROLES = [
  { value: "builder", icon: Building2, hint: "I own houses" },
  { value: "vendor", icon: Truck, hint: "I supply materials" },
] as const;

export function RegisterForm() {
  const [state, formAction] = useActionState(register, {});
  const v = state.values;

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="mb-2 text-sm font-medium">I am a</legend>
        {ROLES.map(({ value, icon: Icon, hint }) => (
          <label key={value} className="flex min-h-11 cursor-pointer flex-col gap-1 rounded-lg border border-input p-3 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-ring">
            <span className="flex items-center gap-2 font-semibold capitalize">
              <input type="radio" name="role" value={value} required defaultChecked={(v?.role ?? "builder") === value} className="sr-only" />
              <Icon className="size-5 text-link" aria-hidden />
              {value}
            </span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-2">
        <Label htmlFor="reg-name">Full name</Label>
        <Input id="reg-name" name="fullName" autoComplete="name" required minLength={2} maxLength={100} defaultValue={v?.fullName} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="reg-company">Company name (optional)</Label>
        <Input id="reg-company" name="companyName" autoComplete="organization" maxLength={120} defaultValue={v?.companyName} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="reg-email">Email</Label>
        <Input id="reg-email" type="email" name="email" autoComplete="email" required defaultValue={v?.email} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="reg-password">Password</Label>
        <PasswordInput id="reg-password" name="password" autoComplete="new-password" required minLength={8} maxLength={72} aria-describedby="password-hint" />
        <span id="password-hint" className="hint">At least 8 characters, with a letter and a number.</span>
      </div>
      <SubmitButton className="w-full" pendingText="Creating account…">Create account</SubmitButton>
      <p className="border-t pt-5 text-center text-sm text-muted-foreground">
        Already registered? <Link className="link" href="/login">Log in</Link>
      </p>
    </form>
  );
}
