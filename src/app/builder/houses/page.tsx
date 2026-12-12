import { Building2, ChevronRight, MapPin, Plus, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/SubmitButton";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, PageHeader } from "@/components/common";
import { FormDrawer } from "@/components/FormDrawer";
import { HouseForm } from "@/components/HouseForm";
import { can, requireAccess } from "@/lib/permissions";
import { cleanSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import type { House } from "@/lib/types";

function HouseCard({ house }: { house: House }) {
  const invoices = house.invoices?.[0]?.count ?? 0;
  return (
    <Link href={`/builder/houses/${house.id}`} className="group block h-full rounded-xl">
      <Card className="h-full flex-row gap-3 px-4 transition-[box-shadow,translate] duration-200 group-hover:-translate-y-0.5 group-hover:shadow-raised group-hover:ring-primary/40 motion-reduce:group-hover:translate-y-0">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink">
          <Building2 className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="code block text-link">{house.house_code}</span>
          <span className="block truncate font-semibold">{house.name}</span>
          <span className="mt-1 flex gap-1 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="line-clamp-2">{house.address}</span>
          </span>
          <span className="mt-2 inline-flex rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">{invoices} {invoices === 1 ? "invoice" : "invoices"}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 self-center text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
      </Card>
    </Link>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description The builder's houses with their invoice count, searchable by name or House ID (?q=);
 * "Add house" opens the house form in a drawer (also opened by ?new=1).
 */
export default async function HousesPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  await requireAccess("builder", "Houses");
  const canCreate = await can("Houses", "create");
  const { q = "", new: openNew } = await searchParams;
  const search = cleanSearch(q);

  const supabase = await createClient();
  let query = supabase.from("houses").select("*, invoices(count)").order("created_at", { ascending: false });
  if (search) query = query.or(`name.ilike.%${search}%,house_code.ilike.%${search}%`);
  const { data, error } = await query;
  if (error) throw new Error("Could not load houses.");
  const houses = data as House[];
  const addHouse = (openOnLoad = false) => canCreate && (
    <FormDrawer title="Add house" description="The House ID and QR code are generated automatically." icon={<Building2 />}
      trigger={<Button><Plus aria-hidden />Add house</Button>} openParam={{ name: "new", open: openOnLoad }}>
      <HouseForm />
    </FormDrawer>
  );

  return (
    <>
      <PageHeader title="Houses" subtitle={`${houses.length} ${houses.length === 1 ? "house" : "houses"}${search ? " found" : ""}`}>
        {addHouse(openNew === "1")}
      </PageHeader>
      <Form action="/builder/houses" className="mb-5 flex max-w-md gap-2" role="search">
        <Input name="q" type="search" defaultValue={q} maxLength={60} placeholder="House name or House ID" aria-label="Search houses" />
        <SubmitButton variant="outline" pendingText="Searching…"><Search aria-hidden />Search</SubmitButton>
      </Form>
      {houses.length === 0 ? (
        <EmptyState icon={Building2} action={search ? <Button asChild variant="outline"><Link href="/builder/houses">Show all houses</Link></Button> : addHouse()}>
          {search ? `No house matches “${q}”.` : "No houses yet. Add your first house to get its QR code."}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {houses.map((h) => <li key={h.id}><HouseCard house={h} /></li>)}
        </ul>
      )}
    </>
  );
}
