import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";
import { getProfile } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirect";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; inactive?: string }> }) {
  const profile = await getProfile();
  if (profile) redirect(`/${profile.role}`);
  const { next = "", inactive } = await searchParams;
  return (
    <AuthShell title="Log in">
      <LoginForm next={safeNextPath(next)} notice={inactive === "1" ? "Your account is inactive. Ask the administrator." : undefined} />
    </AuthShell>
  );
}
