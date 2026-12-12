// POST /api/admin/rights : the super admin adds a right. RLS lets only an admin write this table.
import { revalidatePath } from "next/cache";
import { validateRight } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Adds a right after validating it; duplicates are refused by the database.
 */
export const POST = route(async (request) => {
  await authorize("admin", { module: "Rights", right: "create" });
  const body = await readBody(request);
  const input = { name: text(body.name), url: text(body.url), status: text(body.status) };
  const invalid = validateRight(input);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.from("rights").insert({ name: input.name, url: input.url, status: input.status });
  if (error) throw dbError(error);
  revalidatePath("/admin", "layout");
  return { success: "Right added." };
});
