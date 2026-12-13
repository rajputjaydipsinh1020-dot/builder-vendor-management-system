import { requireRole } from "@/lib/auth";

/** Only vendor accounts may open /vendor/**; the sidebar comes from the shared (app) layout. */
export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  await requireRole("vendor");
  return children;
}
