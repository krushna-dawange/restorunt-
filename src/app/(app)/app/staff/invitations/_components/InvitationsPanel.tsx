"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { TextInput, SelectInput } from "@/components/ui/FormField";
import { Button, OutlineButton } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { inviteStaffAction, revokeInvitationAction } from "@/lib/server/actions/staff";

type Invitation = {
  id: string;
  email: string;
  role_id: string | null;
  role_name: string | null;
  outlet_id: string | null;
  status: string;
  expires_at: string;
  created_at: string;
};

type Option = { id: string; name: string };

export function InvitationsPanel({
  invitations,
  outlets,
  roles,
}: {
  invitations: Invitation[];
  outlets: Option[];
  roles: Option[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [outletId, setOutletId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ inviteUrl: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setSuccess(null); setPending(true);
    try {
      const result = await inviteStaffAction({
        email,
        role_id: roleId || null,
        outlet_id: outletId || null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const url = result.data.inviteUrl ? `${window.location.origin}${result.data.inviteUrl}` : null;
      setSuccess({ inviteUrl: url ?? "" });
      setEmail("");
      router.refresh();
    } catch {
      setError("Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function revoke(inviteId: string) {
    setPendingId(inviteId);
    const result = await revokeInvitationAction(inviteId);
    setPendingId(null);
    if (!result.ok) { setError(result.error); return; }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleInvite} className="grid gap-4 sm:grid-cols-3">
        <TextInput id="invite-email" label="Staff email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <SelectInput id="invite-role" label="Role" required value={roleId} onChange={(e) => setRoleId(e.target.value)}>
          <option value="">Choose a role</option>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </SelectInput>
        <SelectInput id="invite-outlet" label="Outlet (optional)" value={outletId} onChange={(e) => setOutletId(e.target.value)}>
          <option value="">All outlets</option>
          {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </SelectInput>
        <div className="sm:col-span-3 flex gap-2">
          <Button type="submit" disabled={pending} size="sm">{pending ? "Inviting…" : "Send invitation"}</Button>
        </div>
      </form>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {success ? (
        <Alert tone="success" title="Invitation created">
          The invite link is below. Email is not configured yet (see docs/roadmap.md) — share it with the employee:
          <div className="mt-2 break-all rounded-lg border border-sage-500/30 bg-white px-3 py-2 font-mono text-xs">
            {success.inviteUrl}
          </div>
        </Alert>
      ) : null}

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-charcoal-700">Invitation history</h2>
        <div className="mt-2 space-y-2">
          {invitations.length === 0 ? (
            <p className="py-6 text-center text-sm text-charcoal-700">No invitations yet.</p>
          ) : (
            invitations.map((inv) => (
              <Card key={inv.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-medium text-charcoal-900">{inv.email}</p>
                  <p className="mt-0.5 text-xs text-charcoal-700">
                    {inv.role_name ?? "No role assigned"} · invited {new Date(inv.created_at).toLocaleDateString()} · expires {new Date(inv.expires_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={inv.status === "pending" ? "amber" : inv.status === "accepted" ? "sage" : "neutral"}>
                    {inv.status}
                  </Badge>
                  {inv.status === "pending" ? (
                    <OutlineButton size="sm" disabled={pendingId === inv.id} onClick={() => revoke(inv.id)}>Revoke</OutlineButton>
                  ) : null}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
