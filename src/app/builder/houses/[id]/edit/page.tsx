import { redirect } from "next/navigation";

/** Old address of the "Edit house" page: the form now opens in a drawer on the house page. */
export default async function EditHousePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/builder/houses/${encodeURIComponent(id)}?edit=1`);
}
