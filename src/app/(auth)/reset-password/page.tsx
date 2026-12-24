"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Card } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 12) {
      setError("Password must be at least 12 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setDone(true);
    } catch {
      setError("Unable to update your password. Check the link is still valid and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="This changes the password for your account"
      footer={
        <>
          <Link href="/login" className="font-semibold text-plum-600 hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {done ? (
        <Card className="p-6">
          <Alert tone="success" title="Password updated">
            Your password has been changed.{" "}
            <button
              onClick={() => router.push("/login")}
              className="inline font-semibold text-plum-600 hover:underline"
            >
              Sign in
            </button>
            .
          </Alert>
        </Card>
      ) : (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <Alert tone="error" title="Update failed">
                {error}
              </Alert>
            ) : null}
            <TextInput
              id="password"
              label="New password (min 12 characters)"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <TextInput
              id="confirm"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Updating…" : "Update password"}
            </Button>
          </form>
        </Card>
      )}
    </AuthLayout>
  );
}
