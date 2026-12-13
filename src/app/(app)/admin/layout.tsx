import { requireRole } from "@/lib/auth";

/** Only admin accounts may open /admin/**; the sidebar comes from the shared (app) layout. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  return children;
}
