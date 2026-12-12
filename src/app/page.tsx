import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { Card } from "@/components/ui/card";
import { getProfile } from "@/lib/auth";

export default async function Home() {
  const profile = await getProfile();
  if (profile) redirect(`/${profile.role}`);

  // Logged in (proxy.ts let us through) but there is no profile row.
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="max-w-md items-center gap-4 p-6 text-center">
        <p>Your account has no profile. Log out and register again, or check that schema.sql was run.</p>
        <LogoutButton />
      </Card>
    </main>
  );
}
