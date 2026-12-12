// POST /api/houses : a builder creates a house. The database generates the House ID.
import { revalidatePath } from "next/cache";
import { authorize, dbError, readBody, route } from "@/lib/api-server";
import { houseRow } from "@/lib/house-input";
import { createClient } from "@/lib/supabase/server";

export const POST = route(async (request) => {
  await authorize("builder", { module: "Houses", right: "create" });
  const row = houseRow(await readBody(request));
  const supabase = await createClient();
  const { data, error } = await supabase.from("houses").insert(row).select("id").single();
  if (error) throw dbError(error);
  revalidatePath("/builder", "layout");
  return { redirect: `/builder/houses/${data.id}` };
});
