// Server side RBAC: what the logged-in user may do, read from the database (my_permissions()).
import { redirect } from "next/navigation";
import { cache } from "react";
import { getProfile, requireRole } from "./auth";
import { hasPermission, permissionKey } from "./rbac";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

/** The user's "Module:right" set. cache() = one lookup per request. */
export const getPermissions = cache(async (): Promise<ReadonlySet<string>> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_permissions");
  if (error) throw new Error("Could not load your permissions.");
  const rows = (data ?? []) as { module_name: string; right_name: string }[];
  return new Set(rows.map((r) => permissionKey(r.module_name, r.right_name)));
});

const BUSINESS_MODULES = new Set(["Houses", "Invoices", "Payments"]);

export async function can(module: string, right: string): Promise<boolean> {
  // The super admin only looks at houses, invoices and payments; builders and vendors change them.
  if (right !== "read" && BUSINESS_MODULES.has(module) && (await getProfile())?.role === "admin") return false;
  return hasPermission(await getPermissions(), module, right);
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Top of every protected page: the right kind of account AND the module right
 * (default "read"). Without the right the user goes back to their dashboard.
 */
export async function requireAccess(role: Role, module: string, right = "read"): Promise<Profile> {
  const profile = await requireRole(role);
  if (!(await can(module, right))) redirect(`/${role}`);
  return profile;
}
