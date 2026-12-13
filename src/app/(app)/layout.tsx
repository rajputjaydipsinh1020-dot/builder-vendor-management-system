import { DashboardShell } from "@/components/DashboardShell";
import { requireUser } from "@/lib/auth";
import { navFor } from "@/lib/nav";
import { getPermissions } from "@/lib/permissions";
import { avatarUrl } from "@/lib/supabase/client";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description One layout for every page after login (/admin, /builder, /vendor, /profile): the sidebar
 * is built once from the account's own menu and permissions and stays mounted while pages change,
 * so moving between menu items only reloads the page body.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser();
  const granted = await getPermissions();
  return (
    <DashboardShell role={profile.role} name={profile.company_name ?? profile.full_name}
      groups={navFor(profile.role, granted)} avatar={avatarUrl(profile.avatar_path)}>
      {children}
    </DashboardShell>
  );
}
