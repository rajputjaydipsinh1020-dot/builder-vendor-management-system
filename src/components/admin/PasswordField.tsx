"use client";
import { Dices } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { generatePassword } from "@/lib/password-rules";
import { PasswordChecklist } from "../ChangePasswordForm";
import { PasswordInput } from "../PasswordInput";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description A password input for the super admin with the live rule checklist and a "Generate"
 * button. The password starts visible on purpose (the admin has to read it out); the eye hides it.
 */
export function PasswordField({ id, label }: { id: string; label: string }) {
  const [password, setPassword] = useState("");
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div className="flex-1"><PasswordInput defaultVisible id={id} name="password" autoComplete="off" required maxLength={15} className="font-mono"
          value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="button" variant="outline" onClick={() => setPassword(generatePassword())}><Dices aria-hidden />Generate</Button>
      </div>
      <PasswordChecklist password={password} />
    </div>
  );
}
