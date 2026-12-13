import type { Metadata } from "next";
import { NavigationBridge } from "@/components/NavigationBridge";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini Builder–Vendor Management System",
  description: "Houses, purchase invoices, payments and approvals for builders and vendors.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TooltipProvider delayDuration={150}>{children}</TooltipProvider>
        <Toaster position="top-right" richColors closeButton />
        <NavigationBridge />
      </body>
    </html>
  );
}
