"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { setNavigator } from "@/lib/navigation";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Registers the App Router's push() for src/lib/navigation.ts, so a saved form opens the
 * next page without a full reload. Renders nothing.
 */
export function NavigationBridge() {
  const router = useRouter();
  useEffect(() => {
    setNavigator(router.push);
    return () => setNavigator(null);
  }, [router]);
  return null;
}
