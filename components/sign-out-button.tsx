"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearOfflineCaches } from "@/components/sw-register";

export function SignOutButton({ label }: { label: string }) {
  return (
    <form action="/auth/signout" method="post" onSubmit={() => void clearOfflineCaches()}>
      <Button type="submit" variant="outline" className="w-full">
        <LogOut aria-hidden />
        {label}
      </Button>
    </form>
  );
}
