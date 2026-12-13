// The links in Supabase Auth e-mails (confirm e-mail, reset password) land here.
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description Swaps the one-time code for a login session (cookie), then opens ?next= (only a path on
 * this site, e.g. /change-password after "Forgot password"), else the dashboard. A bad or used link → /login.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    const next = safeNextPath(request.nextUrl.searchParams.get("next") ?? "");
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL("/login?expired=1", request.url));
}
