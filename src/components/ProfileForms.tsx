"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeOwnPassword, saveProfile } from "@/lib/profile-client";
import type { FormState, Profile } from "@/lib/types";
import { AvatarPicker } from "./admin/AvatarPicker";
import { PasswordChecklist } from "./ChangePasswordForm";
import { FormMessage } from "./FormMessage";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";

type Save = (prev: FormState, formData: FormData) => Promise<FormState>;

/** Runs a save; on success a toast + refresh, on error the message stays above the fields. */
function useSaved(save: Save, onDone?: () => void) {
  const router = useRouter();
  return useActionState(async (prev: FormState, formData: FormData) => {
    const result = await save(prev, formData);
    if (!result.error) {
      toast.success(result.success ?? "Saved.");
      onDone?.();
      router.refresh();
    }
    return result;
  }, {});
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description My profile: photo, full name and company (the email, role and status are shown but only
 * the super admin can change them).
 */
export function ProfileForm({ profile, avatar }: { profile: Profile; avatar: string | null }) {
  const [state, formAction] = useSaved(saveProfile.bind(null, profile.id));
  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state.error ? state : {}} />
      <input type="hidden" name="currentAvatar" value={profile.avatar_path ?? ""} />
      <AvatarPicker current={avatar} name="" />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="profile-name">Full name</Label>
          <Input id="profile-name" name="fullName" autoComplete="name" required minLength={2} maxLength={100}
            defaultValue={state.values?.fullName ?? profile.full_name} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="profile-company">Company (optional)</Label>
          <Input id="profile-company" name="companyName" autoComplete="organization" maxLength={120}
            defaultValue={state.values?.companyName ?? profile.company_name ?? ""} />
        </div>
      </div>
      <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
    </form>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Change own password: current password, new password (8–15, live checklist) and confirm;
 * every field has a show / hide eye. The fields are cleared after a successful change.
 */
export function OwnPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [state, formAction] = useSaved(changeOwnPassword, () => {
    setPassword("");
    setConfirm("");
    setFormKey((k) => k + 1);
  });
  const mismatch = confirm.length > 0 && confirm !== password;
  return (
    <form key={formKey} action={formAction} className="space-y-5">
      <FormMessage state={state.error ? state : {}} />
      <div className="grid gap-2 sm:max-w-sm">
        <Label htmlFor="current-password">Current password</Label>
        <PasswordInput id="current-password" name="currentPassword" autoComplete="current-password" required />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="own-new-password">New password</Label>
          <PasswordInput id="own-new-password" name="password" autoComplete="new-password" required maxLength={15}
            value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="own-password-rules" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="own-confirm-password">Confirm new password</Label>
          <PasswordInput id="own-confirm-password" name="confirm" autoComplete="new-password" required maxLength={15}
            value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={mismatch} />
          {mismatch && <span role="alert" className="text-xs text-danger-ink">The two passwords do not match.</span>}
        </div>
      </div>
      <div id="own-password-rules"><PasswordChecklist password={password} /></div>
      <SubmitButton pendingText="Saving…">Change password</SubmitButton>
    </form>
  );
}
