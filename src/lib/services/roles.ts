import type { SupabaseClient } from "@supabase/supabase-js";

export type RoleRow = {
  id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  is_system: boolean;
  permissions: string[];
};

export type PermissionRow = {
  id: string;
  key: string;
  category: string;
  description: string | null;
};

export async function listRoles(service: SupabaseClient, orgId: string): Promise<RoleRow[]> {
  const { data: roles, error } = await service
    .from("roles")
    .select("id, name, description, is_default, is_system")
    .eq("organization_id", orgId)
    .order("name");
  if (error) throw new Error(error.message);

  const roleIds = (roles ?? []).map((r) => r.id);
  const { data: rp } = roleIds.length
    ? await service.from("role_permissions").select("role_id, permission_id").in("role_id", roleIds)
    : { data: [] };

  const permissionIds = [...new Set((rp ?? []).map((r) => r.permission_id))];
  const { data: perms } = permissionIds.length
    ? await service.from("permissions").select("id, key").in("id", permissionIds)
    : { data: [] } as const;

  const permKeyById = new Map((perms ?? []).map((p) => [p.id, p.key]));
  const permsByRole = new Map<string, string[]>();
  for (const row of rp ?? []) {
    const key = permKeyById.get(row.permission_id);
    if (!key) continue;
    if (!permsByRole.has(row.role_id)) permsByRole.set(row.role_id, []);
    permsByRole.get(row.role_id)!.push(key);
  }

  return (roles ?? []).map((r) => ({
    ...r,
    permissions: permsByRole.get(r.id) ?? [],
  }));
}

export async function listPermissions(service: SupabaseClient): Promise<PermissionRow[]> {
  const { data, error } = await service
    .from("permissions")
    .select("id, key, category, description")
    .order("category")
    .order("key");
  if (error) throw new Error(error.message);
  return (data ?? []) as PermissionRow[];
}

export async function setRolePermissions(
  service: SupabaseClient,
  orgId: string,
  roleId: string,
  permissionKeys: string[],
): Promise<void> {
  const { data: role, error } = await service
    .from("roles")
    .select("id")
    .eq("id", roleId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!role) throw new Error("Role not found in this organization");

  const { data: perms, error: permError } = await service
    .from("permissions")
    .select("id, key")
    .in("key", permissionKeys);
  if (permError) throw new Error(permError.message);
  const permsByKey = new Map((perms ?? []).map((p) => [p.key, p.id]));
  const missing = permissionKeys.filter((k) => !permsByKey.has(k));
  if (missing.length > 0) throw new Error(`Unknown permissions: ${missing.join(", ")}`);

  await service.from("role_permissions").delete().eq("role_id", roleId);
  const grants = permissionKeys.map((key) => ({ role_id: roleId, permission_id: permsByKey.get(key)! }));
  if (grants.length > 0) {
    const { error: insertError } = await service.from("role_permissions").insert(grants);
    if (insertError) throw new Error(insertError.message);
  }
}

export async function createRole(
  service: SupabaseClient,
  orgId: string,
  name: string,
  description?: string,
): Promise<RoleRow | null> {
  const { data, error } = await service
    .from("roles")
    .insert({
      organization_id: orgId,
      name: name.trim(),
      description: description?.trim() || null,
      is_default: false,
      is_system: false,
    })
    .select("id, name, description, is_default, is_system")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, permissions: [] };
}
