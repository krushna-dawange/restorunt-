"use client";

import Link from "next/link";
import { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Card } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const origin = window.location.origin;
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${origin}/auth/callback` },
      });
      if (resendError) {
        setError(resendError.message);
        return;
      }
      setSent(true);
    } catch {
      setError("Unable to resend. Please try again later.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Check your inbox, then verify the link"
      footer={
        <>
          <Link href="/login" className="font-semibold text-plum-600 hover:underline">
            Something went wrong? Sign in
          </Link>
        </>
      }
    >
      {sent ? (
        <Card className="p-6">
          <Alert tone="success" title="Verification email sent">
            Checked <strong>{email}</strong> — a new verification link is on its way. The link expires
            in 24 hours.
          </Alert>
        </Card>
      ) : (
        <Card className="p-6">
          <form onSubmit={handleResend} className="space-y-4">
            <Alert tone="info" title="Where is it?">
              Email links may land in spam, or may take a few minutes to arrive. Check before resending.
            </Alert>
            {error ? (
              <Alert tone="error" title="Couldn't resend">
                {error}
              </Alert>
            ) : null}
            <TextInput
              id="email"
              label="Email to resend verification to"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Sending…" : "Resend verification"}
            </Button>
          </form>
        </Card>
      )}
    </AuthLayout>
  );
}
