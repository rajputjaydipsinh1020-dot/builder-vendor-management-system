import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";
import { getProfile } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirect";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; inactive?: string; expired?: string }> }) {
  const profile = await getProfile();
  if (profile) redirect(`/${profile.role}`);
  const { next = "", inactive, expired } = await searchParams;
  const notice = inactive === "1" ? "Your account is inactive. Ask the administrator."
    : expired === "1" ? "That link has expired or was already used. Ask for a new one." : undefined;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your houses, invoices and payments.">
      <LoginForm next={safeNextPath(next)} notice={notice} />
    </AuthShell>
  );
}
