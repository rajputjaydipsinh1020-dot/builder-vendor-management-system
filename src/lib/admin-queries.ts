// Database reads for the super admin screens. RLS and is_admin() decide what comes back.
import { createClient } from "./supabase/server";
import { enabledWidgets } from "./dashboard-widgets";
import type { ModuleRow, PermissionRow, Profile, RightRow, Role, RoleRow, UserRow, WidgetRow } from "./types";

async function read<T>(query: PromiseLike<{ data: unknown; error: unknown }>, what: string): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(`Could not load ${what}.`);
  return data as T;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Everything the roles screen needs: roles, modules, rights and the permission matrix.
 */
export async function getRbac() {
  const supabase = await createClient();
  const [roles, modules, rights, permissions] = await Promise.all([
    read<RoleRow[]>(supabase.from("roles").select("*").order("is_system", { ascending: false }).order("name"), "roles"),
    read<ModuleRow[]>(supabase.from("modules").select("*").order("is_system", { ascending: false }).order("name"), "modules"),
    read<RightRow[]>(supabase.from("rights").select("*").order("name"), "rights"),
    read<PermissionRow[]>(supabase.from("role_permissions").select("*"), "permissions"),
  ]);
  return { roles, modules, rights, permissions };
}

export async function getUsers() {
  const supabase = await createClient();
  return read<UserRow[]>(supabase.rpc("admin_list_users"), "users");
}

export async function getWidgets() {
  const supabase = await createClient();
  return read<WidgetRow[]>(supabase.from("dashboard_widgets").select("*"), "dashboard settings");
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Returns show(key): true when the super admin has not switched that dashboard part off
 * for this user's role (no saved row means it is shown).
 */
export async function getWidgetFilter(profile: Profile, kind: Role = profile.role): Promise<(key: string) => boolean> {
  const supabase = await createClient();
  const rows = await read<WidgetRow[]>(supabase.from("dashboard_widgets").select("*").eq("role_id", profile.role_id), "dashboard settings");
  const on = enabledWidgets(kind, rows);
  return (key) => on.has(key);
}
