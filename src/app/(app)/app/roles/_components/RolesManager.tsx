"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, OutlineButton } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/FormField";
import { Alert } from "@/components/ui/Alert";
import { setRolePermissionsAction, createRoleAction } from "@/lib/server/actions/roles";

type Role = { id: string; name: string; description: string | null; is_default: boolean; is_system: boolean; permissions: string[] };
type Permission = { id: string; key: string; category: string; description: string | null };

export function RolesManager({ roles, permissions }: { roles: Role[]; permissions: Permission[] }) {
  const router = useRouter();
  const [local, setLocal] = useState<Record<string, string[]>>(
    Object.fromEntries(roles.map((r) => [r.id, r.permissions])),
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  async function togglePermission(roleId: string, key: string) {
    setError(null); setSuccess(null);
    const current = local[roleId] ?? [];
    const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    setLocal({ ...local, [roleId]: next });
    setPendingKey(roleId);
    try {
      const result = await setRolePermissionsAction(roleId, next);
      if (!result.ok) { setError(result.error); return; }
      setSuccess(`Saved permissions for this role.`);
      router.refresh();
    } finally {
      setPendingKey(null);
    }
  }

  async function createRole() {
    setError(null); setSuccess(null);
    const result = await createRoleAction(newName);
    if (!result.ok) { setError(result.error); return; }
    setNewName("");
    setSuccess("Role created.");
    router.refresh();
  }

  const byCategory = new Map<string, Permission[]>();
  for (const p of permissions) {
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category)!.push(p);
  }

  return (
    <div className="space-y-5">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <TextInput id="role-name" label="" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New role name" />
          <Button size="sm" onClick={createRole} disabled={!newName.trim()}>Create role</Button>
        </div>
      </Card>

      {roles.map((role) => (
        <Card key={role.id} className="p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-charcoal-900">{role.name}</h2>
            {role.is_system ? <Badge tone="plum">system</Badge> : null}
            {role.is_default ? <Badge tone="neutral">default</Badge> : null}
            <span className="ml-auto text-xs text-charcoal-700">{(local[role.id] ?? []).length} permissions</span>
          </div>
          <p className="mt-1 text-sm text-charcoal-700">{role.description ?? ""}</p>
          <div className="mt-4 space-y-3">
            {[...byCategory.entries()].map(([category, perms]) => (
              <details key={category} className="group rounded-lg border border-ivory-200 bg-ivory-50/50">
                <summary className="cursor-pointer list-none px-3 py-2 text-xs font-semibold uppercase tracking-wide text-charcoal-700 hover:text-charcoal-900">
                  {category} <span className="font-normal text-charcoal-700/70">({perms.length})</span>
                </summary>
                <div className="grid gap-2 px-3 pb-3 md:grid-cols-2">
                  {perms.map((p) => (
                    <label key={p.id} className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-white">
                      <input
                        type="checkbox"
                        checked={(local[role.id] ?? []).includes(p.key)}
                        disabled={pendingKey === role.id}
                        onChange={() => togglePermission(role.id, p.key)}
                        className="mt-0.5 h-4 w-4 rounded border-ivory-200 text-plum-600 focus:ring-plum-300"
                      />
                      <span className="text-sm text-charcoal-800">
                        <code className="text-xs">{p.key}</code>
                        <span className="block text-xs text-charcoal-700">{p.description ?? ""}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
