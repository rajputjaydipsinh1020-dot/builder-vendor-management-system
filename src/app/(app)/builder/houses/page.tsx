import { PageHeader } from "@/components/common";
import { HouseDrawer } from "@/components/HouseDrawer";
import { HousesTable } from "@/components/tables/HousesTable";
import { can, requireAccess } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import type { House } from "@/lib/types";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description The builder's houses in a data table (search, sort, pages) with their invoice count.
 * "Add house" (Houses: create) opens the form in a drawer, also via ?new=1; view / edit / delete are
 * items of the Action column, each shown only with its right; "Add house" sits in the table toolbar.
 */
export default async function HousesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await requireAccess("builder", "Houses");
  const [{ new: openNew }, canCreate, canEdit, canDelete] = await Promise.all([
    searchParams, can("Houses", "create"), can("Houses", "update"), can("Houses", "delete"),
  ]);

  const supabase = await createClient();
  const { data, error } = await supabase.from("houses").select("*, invoices(count)").order("created_at", { ascending: false });
  if (error) throw new Error("Could not load houses.");
  const houses = data as House[];

  return (
    <>
      <PageHeader title="Houses" subtitle={`Your houses, each with its own House ID and QR code · ${houses.length} ${houses.length === 1 ? "house" : "houses"}`} />
      <HousesTable houses={houses} canEdit={canEdit} canDelete={canDelete} action={canCreate && <HouseDrawer openOnLoad={openNew === "1"} />} />
    </>
  );
}
