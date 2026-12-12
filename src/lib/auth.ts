import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

/** The logged-in user's profile, or null. cache() = one lookup per request. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, role, role_id, full_name, company_name, status, avatar_path, must_change_password")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load your profile.");
  return profile as Profile | null;
});

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Call at the top of every protected page: logged in, account active, password already
 * changed (first login goes to /change-password), and the right kind of account.
 */
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.status !== "active") redirect("/auth/signout?reason=inactive");
  if (profile.must_change_password) redirect("/change-password");
  // The super admin may open every area (read-only there: the API routes of builder / vendor stay closed to them).
  if (profile.role !== role && profile.role !== "admin") redirect(`/${profile.role}`);
  return profile;
}
