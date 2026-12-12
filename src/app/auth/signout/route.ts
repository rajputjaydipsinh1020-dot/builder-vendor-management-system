// Signs the user out and returns to the login page (used when an account has been deactivated).
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const login = new URL("/login", request.url);
  if (request.nextUrl.searchParams.get("reason") === "inactive") login.searchParams.set("inactive", "1");
  return NextResponse.redirect(login);
}
