import { RoleLayout } from "@/components/RoleLayout";

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayout role="vendor">{children}</RoleLayout>;
}
