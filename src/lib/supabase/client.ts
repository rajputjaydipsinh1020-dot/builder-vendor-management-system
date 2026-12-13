// The browser's Supabase client (publishable key only). Used for the avatar upload; Storage policies
// let a super admin write any photo and every user only into their own folder (<user id>/…).
import { createBrowserClient } from "@supabase/ssr";
import { cookieOptions, supabaseEnv } from "./env";

export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key, { cookieOptions });
}

/** The public address of an uploaded avatar, or null when the user has none. */
export function avatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${supabaseEnv().url}/storage/v1/object/public/avatars/${path}`;
}
