import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cookieOptions, supabaseEnv } from "./env";

/**
 * Supabase client for server code (pages and server actions).
 * It reads the logged-in user's session from cookies, so every query runs as
 * that user and Row Level Security applies.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Pages cannot write cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}
