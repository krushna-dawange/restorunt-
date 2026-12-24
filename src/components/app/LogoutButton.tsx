"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { GhostButton } from "@/components/ui/Button";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Even if sign-out API fails, navigate away — session cookies may persist client-side.
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <GhostButton onClick={handleLogout} disabled={pending} size="sm">
      {pending ? "Signing out…" : "Sign out"}
    </GhostButton>
  );
}
