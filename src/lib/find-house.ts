import { parseHouseCode } from "./house-code";
import { createClient } from "./supabase/server";
import type { FoundHouse } from "./types";

export type { FoundHouse };

export async function findHouse(input: string): Promise<FoundHouse | null> {
  const code = parseHouseCode(input);
  if (!code) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("find_house_by_code", { p_house_code: code });
  if (error) throw new Error("Could not search for the house.");
  return (data as FoundHouse[])[0] ?? null;
}
