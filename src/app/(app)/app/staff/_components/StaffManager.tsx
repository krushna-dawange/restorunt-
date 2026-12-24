"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { SelectInput } from "@/components/ui/FormField";
import { changeMemberRoleAction, setMemberStatusAction } from "@/lib/server/actions/staff";

type Member = {
  id: string;
  user_id: string;
  role_id: string | null;
  status: string;
  accepted_at: string | null;
  suspended_at: string | null;
  email: string | null;
  full_name: string | null;
  role_name: string | null;
};

type Role = { id: string; name: string; is_system: boolean };

export function StaffManager({ members, roles }: { members: Member[]; roles: Role[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [pendingMemberId, setPendingMemberId] = useState<string | null>(null);

  async function updateRole(membershipId: string, roleId: string | null) {
    setError(null);
    setPendingMemberId(membershipId);
    const result = await changeMemberRoleAction(membershipId, roleId);
    setPendingMemberId(null);
    if (!result.ok) { setError(result.error); return; }
    router.refresh();
  }

  async function toggleStatus(memberId: string, status: "active" | "suspended") {
    setError(null);
    setPendingMemberId(memberId);
    const result = await setMemberStatusAction(memberId, status, status === "suspended" ? "Suspended by owner" : undefined);
    setPendingMemberId(null);
    if (!result.ok) { setError(result.error); return; }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {members.length === 0 ? (
        <p className="py-6 text-center text-sm text-charcoal-700">No staff yet. Invite your team to get started.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ivory-200 text-xs uppercase tracking-wide text-charcoal-700">
                <th className="py-2 pr-4">Staff</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b border-ivory-100 last:border-0">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-charcoal-900">{m.full_name ?? m.email ?? "—"}</p>
                    <p className="text-xs text-charcoal-700">{m.email ?? "—"}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <SelectInput
                      id={`role-${m.id}`}
                      label=""
                      value={m.role_id ?? ""}
                      disabled={pendingMemberId === m.id}
                      onChange={(e) => updateRole(m.id, e.target.value || null)}
                      className="min-w-44"
                    >
                      <option value="">— no role —</option>
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}{r.is_system ? " (system)" : ""}</option>
                      ))}
                    </SelectInput>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge tone={m.status === "active" ? "sage" : "coral"}>
                      {m.status === "active" ? "Active" : "Suspended"}
                    </Badge>
                  </td>
                  <td className="py-3">
                    {m.status === "active" ? (
                      <Button variant="outline" size="sm" disabled={pendingMemberId === m.id} onClick={() => toggleStatus(m.id, "suspended")}>
                        Suspend
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" disabled={pendingMemberId === m.id} onClick={() => toggleStatus(m.id, "active")}>
                        Reactivate
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
