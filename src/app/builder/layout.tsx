import { RoleLayout } from "@/components/RoleLayout";

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayout role="builder">{children}</RoleLayout>;
}
