import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/RegisterForm";
import { getProfile } from "@/lib/auth";

export default async function RegisterPage() {
  const profile = await getProfile();
  if (profile) redirect(`/${profile.role}`);
  return (
    <AuthShell title="Create your account">
      <RegisterForm />
    </AuthShell>
  );
}
