"use client";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/api-client";

export function LogoutButton() {
  return (
    <Button type="button" variant="outline" onClick={logout}>
      <LogOut aria-hidden />Log out
    </Button>
  );
}
