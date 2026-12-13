import { KeyRound, UserRound } from "lucide-react";
import { ActiveBadge, PageHeader, SectionCard } from "@/components/common";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OwnPasswordForm, ProfileForm } from "@/components/ProfileForms";
import { requireUser } from "@/lib/auth";
import { avatarUrl } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";

const ROLE_LABEL = { admin: "Super admin", builder: "Builder", vendor: "Vendor" } as const;
// Underline tabs (shadcn "line" variant): plain text on a full-width bottom border, the active tab in the
// primary colour with a 2px underline sitting on that border, so they read as tabs, not buttons.
const TAB = "h-11! flex-none rounded-none px-1 text-muted-foreground hover:text-foreground data-active:text-primary! after:bg-primary! after:-bottom-px!";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description My profile, for every role, in two tabs: "My profile" (default: account facts, edit name /
 * company / photo) and "Change password" (current password checked first). ?tab=password opens the second.
 */
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [profile, { tab }] = await Promise.all([requireUser(), searchParams]);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "";

  return (
    <>
      <PageHeader title="My profile" subtitle="Your details and password." />
      <Tabs defaultValue={tab === "password" ? "password" : "profile"} className="gap-6">
        <TabsList variant="line" className="h-auto! w-full justify-start gap-6 border-b p-0">
          <TabsTrigger value="profile" className={TAB}><UserRound aria-hidden />My profile</TabsTrigger>
          <TabsTrigger value="password" className={TAB}><KeyRound aria-hidden />Change password</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <SectionCard title="Profile" icon={UserRound}
            aside={<span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">{email} · {ROLE_LABEL[profile.role]} <ActiveBadge status={profile.status} /></span>}>
            <div className="p-4 sm:p-5"><ProfileForm profile={profile} avatar={avatarUrl(profile.avatar_path)} /></div>
          </SectionCard>
        </TabsContent>
        <TabsContent value="password">
          <SectionCard title="Change password" icon={KeyRound}>
            <div className="p-4 sm:p-5"><OwnPasswordForm /></div>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </>
  );
}
