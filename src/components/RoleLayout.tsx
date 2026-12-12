import { DashboardShell } from "@/components/DashboardShell";
import { requireRole } from "@/lib/auth";
import { navFor } from "@/lib/nav";
import { getPermissions } from "@/lib/permissions";
import { hasPermission } from "@/lib/rbac";
import { avatarUrl } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The layout of /admin, /builder and /vendor: guards the account kind, then builds the
 * sidebar from the user's permissions (the Settings link only for those who may read Settings).
 */
export async function RoleLayout({ role, children }: { role: Role; children: React.ReactNode }) {
  const profile = await requireRole(role);
  const granted = await getPermissions();
  return (
    // The sidebar follows the logged-in account (the super admin keeps the full menu on builder / vendor pages too).
    <DashboardShell role={profile.role} name={profile.company_name ?? profile.full_name} groups={navFor(profile.role, granted)}
      avatar={avatarUrl(profile.avatar_path)} settings={profile.role === "admin" && hasPermission(granted, "Settings", "read")}>
      {children}
    </DashboardShell>
  );
}
