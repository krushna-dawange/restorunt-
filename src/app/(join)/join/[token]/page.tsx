import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/context";
import { AuthLayout } from "@/components/app/AuthLayout";
import { JoinAccept } from "./_components/JoinAccept";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getCurrentUser();

  if (!user) {
    return (
      <AuthLayout title="Accept your invitation" subtitle="You've been invited to join an organization.">
        <div className="space-y-4">
          <p className="text-sm text-charcoal-700">
            Sign in or create an account with the email your invitation was sent to.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/login?next=${encodeURIComponent(`/join/${token}`)}`}
              className="rounded-lg bg-coral-500 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-coral-600 btn-focus-visible"
            >
              Sign in
            </Link>
            <Link
              href={`/register?next=${encodeURIComponent(`/join/${token}`)}`}
              className="rounded-lg border border-ivory-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-charcoal-800 transition hover:bg-ivory-100 btn-focus-visible"
            >
              Create account
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Accept your invitation" subtitle={`Welcome, ${user.fullName ?? user.email ?? "staff"} — you've been invited to an organization.`}>
      <JoinAccept token={token} />
    </AuthLayout>
  );
}
