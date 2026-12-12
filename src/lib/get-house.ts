import { notFound } from "next/navigation";
import { createClient } from "./supabase/server";
import type { House } from "./types";

/** Returns the house only if the logged-in builder owns it (RLS). */
export async function getHouse(id: string): Promise<House> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("houses").select("*").eq("id", id).maybeSingle();
  if (error && error.code !== "22P02") throw new Error("Could not load the house.");
  if (!data) notFound();
  return data as House;
}
