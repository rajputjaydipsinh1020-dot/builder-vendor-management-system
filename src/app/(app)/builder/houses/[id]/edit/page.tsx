import { redirect } from "next/navigation";

/** Old address of the "Edit house" page: houses are edited from the Action column of the houses list. */
export default async function EditHousePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/builder/houses/${encodeURIComponent(id)}`);
}
