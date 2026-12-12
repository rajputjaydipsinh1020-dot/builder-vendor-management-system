import { redirect } from "next/navigation";

/** Old address of the invoice form: it now opens in a drawer on "Find a house" for that house. */
export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ house?: string }> }) {
  const { house = "" } = await searchParams;
  redirect(house ? `/vendor/find?code=${encodeURIComponent(house)}&new=1` : "/vendor/find");
}
