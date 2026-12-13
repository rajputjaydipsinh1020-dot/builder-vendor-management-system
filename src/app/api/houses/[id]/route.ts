// PATCH /api/houses/:id (edit) and DELETE /api/houses/:id, both from the houses table's Action column.
// RLS limits both to the owner and to roles with Houses: update / delete.
import { revalidatePath } from "next/cache";
import { ApiError, authorize, dbError, readBody, route } from "@/lib/api-server";
import { houseRow } from "@/lib/house-input";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

export const PATCH = route(async (request, { params }: Context) => {
  await authorize("builder", { module: "Houses", right: "update" });
  const { id } = await params;
  const row = houseRow(await readBody(request));
  const supabase = await createClient();
  const { data, error } = await supabase.from("houses").update(row).eq("id", id).select("id").maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new ApiError(404, "House not found.");
  revalidatePath("/builder", "layout");
  return { success: "House saved." };
});

export const DELETE = route(async (_request, { params }: Context) => {
  await authorize("builder", { module: "Houses", right: "delete" });
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.from("houses").delete().eq("id", id).select("id");
  if (error) throw dbError(error);
  if (!data?.length) throw new ApiError(404, "House not found.");
  revalidatePath("/builder", "layout");
  return { success: "House deleted." };
});
