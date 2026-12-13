// NEXT_PUBLIC_ values are safe to expose. Next.js needs them written out in full.
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase settings are missing. Copy .env.example to .env.local and fill it in.");
  }
  return { url, key };
}

/**
 * Options of the session cookies (sb-<project>-auth-token, which hold the access JWT + refresh token).
 * secure = only sent over HTTPS in production; sameSite lax = not sent by other sites' forms (CSRF).
 * Not httpOnly: the browser client needs the token for the avatar upload, as Supabase SSR intends;
 * the server never trusts the cookie without verifying the JWT (auth.getClaims()).
 */
export const cookieOptions = { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;
