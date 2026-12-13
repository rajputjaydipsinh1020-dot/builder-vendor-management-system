// Runs before every page request (this file was called middleware.ts before Next.js 16).
// 1. Refreshes the login session cookie.
// 2. Sends visitors who are not logged in to /login.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, supabaseEnv } from "@/lib/supabase/env";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Refreshes the Supabase session and sends anonymous visitors to /login?next=<page>, so they return to the page (e.g. a scanned house link) after logging in.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // getClaims() verifies the token. Never trust the cookie without checking it.
  const { data } = await supabase.auth.getClaims();

  const path = request.nextUrl.pathname;
  const isPublic = path === "/login" || path === "/register" || path === "/forgot-password" || path.startsWith("/auth/");
  // API routes check the login themselves and reply with JSON instead of redirecting.
  const isApi = path.startsWith("/api/");
  if (!data?.claims && !isPublic && !isApi) {
    // Remember the page (for example a scanned house QR link) to return to after login.
    const login = new URL("/login", request.url);
    if (path !== "/") login.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
