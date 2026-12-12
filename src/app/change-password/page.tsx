import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { getProfile } from "@/lib/auth";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Where a user lands on the first login (or after an admin reset): choose a new password
 * before anything else. Needs a login but not the "already changed" check, or it would loop.
 */
export default async function ChangePasswordPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.status !== "active") redirect("/auth/signout?reason=inactive");
  return (
    <AuthShell title="Choose a new password">
      <p className="-mt-2 mb-5 text-sm text-muted-foreground">
        {profile.must_change_password
          ? "For your security, set your own password before you continue."
          : "Choose a new password for your account."}
      </p>
      <ChangePasswordForm />
    </AuthShell>
  );
}
