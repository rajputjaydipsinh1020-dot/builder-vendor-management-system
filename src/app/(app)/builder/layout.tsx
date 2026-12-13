import { requireRole } from "@/lib/auth";

/** Only builder accounts may open /builder/**; the sidebar comes from the shared (app) layout. */
export default async function BuilderLayout({ children }: { children: React.ReactNode }) {
  await requireRole("builder");
  return children;
}
