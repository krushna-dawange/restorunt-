"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { acceptInviteAction } from "@/lib/server/actions/staff";

export function JoinAccept({ token }: { token: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"pending" | "accepted" | "error">("pending");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await acceptInviteAction(token);
      if (cancelled) return;
      if (result.ok) {
        setStatus("accepted");
        router.push("/app/dashboard");
        router.refresh();
      } else {
        setStatus("error");
        setMessage(result.error ?? "This invitation could not be accepted.");
      }
    })();
    return () => { cancelled = true; };
  }, [token, router]);

  if (status === "pending") {
    return <p className="text-sm text-charcoal-700">Accepting your invitation…</p>;
  }

  if (status === "error") {
    return (
      <div className="space-y-3">
        <Alert tone="error">{message}</Alert>
        <Button variant="outline" size="sm" onClick={() => router.push("/app/dashboard")}>
          Go to dashboard
        </Button>
      </div>
    );
  }

  return <p className="text-sm text-charcoal-700">Invitation accepted. Redirecting…</p>;
}
