// The browser's Supabase client (publishable key only). Used for the avatar upload;
// Storage policies let only a super admin write to the avatars bucket.
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}

/** The public address of an uploaded avatar, or null when the user has none. */
export function avatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${supabaseEnv().url}/storage/v1/object/public/avatars/${path}`;
}
