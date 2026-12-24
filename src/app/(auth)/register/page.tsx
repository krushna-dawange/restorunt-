"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Card } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

function RegisterForm() {
  const search = useSearchParams();
  const next = search.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/app/dashboard";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const origin = window.location.origin;
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          data: { full_name: name || undefined },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      setDone(true);
    } catch {
      setError("Unable to create your account. Please try again later.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Register your business"
      subtitle="Create your account, then verify your email"
      footer={
        <>
          Already have an account?{" "}
          <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-plum-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {done ? (
        <Card className="p-6">
          <div className="space-y-4">
            <Alert tone="success" title="Check your inbox">
              We sent a verification link to <strong>{email}</strong>. Until you verify it, the
              account cannot sign in or create an organization.
            </Alert>
            <p className="text-sm text-charcoal-700">
              Didn&apos;t receive it? Check spam, or{" "}
              <Link href="/verify-email" className="font-semibold text-plum-600 hover:underline">
                try resending
              </Link>
              .
            </p>
            <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="block text-center">
              <Button className="w-full">Go to sign in</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <Alert tone="error" title="Registration failed">
                {error}
              </Alert>
            ) : null}
            <TextInput
              id="name"
              label="Your name (optional)"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextInput
              id="email"
              label="Business email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextInput
              id="password"
              label="Password (min 12 characters)"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-charcoal-700">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="h-4 w-4 rounded border-ivory-200 text-plum-600 focus:ring-plum-300"
              />
              Show password
            </label>
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Creating account…" : "Create account"}
            </Button>
          </form>
        </Card>
      )}
    </AuthLayout>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory-50" />}>
      <RegisterForm />
    </Suspense>
  );
}
