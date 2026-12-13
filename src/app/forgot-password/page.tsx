import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { getProfile } from "@/lib/auth";

/** "Forgot password?": a reset link by e-mail, which opens the new-password page. */
export default async function ForgotPasswordPage() {
  if (await getProfile()) redirect("/");
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new one.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
