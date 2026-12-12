// POST /api/auth/logout
import { route } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";

export const POST = route(async () => {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return { redirect: "/login" };
});
