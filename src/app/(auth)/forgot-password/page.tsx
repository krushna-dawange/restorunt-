"use client";

import Link from "next/link";
import { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Card } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const origin = window.location.origin;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      });
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setDone(true);
    } catch {
      setError("Unable to send the reset link. Please try again later.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll send you an email with a reset link"
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-plum-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {done ? (
        <Card className="p-6">
          <Alert tone="success" title="Check your email">
            If an account exists for <strong>{email}</strong>, a reset link is on its way.
          </Alert>
        </Card>
      ) : (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <Alert tone="error" title="Couldn't send link">
                {error}
              </Alert>
            ) : null}
            <TextInput
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        </Card>
      )}
    </AuthLayout>
  );
}
