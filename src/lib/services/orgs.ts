import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_PERMISSIONS, DEFAULT_ROLES } from "./defaults";
import { recordAudit } from "./audit";
import { slugify, type OrganizationInput } from "@/lib/validation/schemas";
import type { CurrentUser } from "@/lib/auth/context";

export type OrgRow = {
  id: string;
  name: string;
  slug: string;
  legal_name: string | null;
  hospitality_type: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  owner_id: string | null;
  settings: Record<string, unknown>;
  created_at: string;
};

export async function listUserOrganizations(
  service: SupabaseClient,
  userId: string,
): Promise<OrgRow[]> {
  const { data: memberships, error } = await service
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", userId)
    .not("accepted_at", "is", null)
    .eq("status", "active");
  if (error || !memberships || memberships.length === 0) return [];
  const { data: orgs, error: orgError } = await service
    .from("organizations")
    .select("*")
    .in("id", memberships.map((m) => m.organization_id))
    .order("name");
  if (orgError) throw new Error(orgError.message);
  return orgs ?? [];
}

export async function getOrganization(service: SupabaseClient, orgId: string): Promise<OrgRow | null> {
  const { data, error } = await service.from("organizations").select("*").eq("id", orgId).single();
  if (error || !data) return null;
  return data as OrgRow;
}

/**
 * Creates an organization with its owner membership, default roles and
 * default permissions, and an audit record. Server-side: the caller must
 * verify the authenticated user and that they don't already own an org
 * with the same slug.
 */
export async function createOrganization(
  service: SupabaseClient,
  user: CurrentUser,
  rawInput: OrganizationInput,
): Promise<OrgRow> {
  const slug = rawInput.slug?.trim() ? rawInput.slug : slugify(rawInput.name);

  const { data: existing } = await service
    .from("organizations")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();
  if (existing) {
    throw new Error(`An organization with slug "${slug}" already exists`);
  }

  const { data: org, error } = await service
    .from("organizations")
    .insert({
      name: rawInput.name.trim(),
      slug,
      legal_name: rawInput.legal_name || null,
      hospitality_type: rawInput.hospitality_type ?? null,
      phone: rawInput.phone || null,
      email: rawInput.email || null,
      address: rawInput.address || null,
      city: rawInput.city || null,
      postal_code: rawInput.postal_code || null,
      country: rawInput.country || null,
      owner_id: user.id,
      settings: {},
    })
    .select("*")
    .single();
  if (error || !org) throw new Error(error?.message ?? "Failed to create organization");

  // Settings row.
  await service.from("organization_settings").insert({ organization_id: org.id });

  // Default permissions + default roles + memberships.
  const permissionIdByKey = new Map<string, string>();
  for (const perm of DEFAULT_PERMISSIONS) {
    const { data: existingPerm } = await service
      .from("permissions")
      .select("id")
      .eq("key", perm.key)
      .maybeSingle();
    if (existingPerm) {
      permissionIdByKey.set(perm.key, existingPerm.id);
      continue;
    }
    const { data: newPerm, error: permError } = await service
      .from("permissions")
      .insert({ key: perm.key, category: perm.category, description: perm.description })
      .select("id")
      .single();
    if (permError || !newPerm) {
      throw new Error(`Failed to seed permission "${perm.key}": ${permError?.message}`);
    }
    permissionIdByKey.set(perm.key, newPerm.id);
  }

  const ownerRoleName = "Owner";
  for (const [index, role] of DEFAULT_ROLES.entries()) {
    const { data: roleRow, error: roleError } = await service
      .from("roles")
      .insert({
        organization_id: org.id,
        name: role.name,
        description: role.description,
        is_default: true,
        is_system: true,
      })
      .select("id")
      .single();
    if (roleError || !roleRow) {
      throw new Error(`Failed to create role "${role.name}": ${roleError?.message}`);
    }

    const grants = role.permissions
      .map((key) => ({ role_id: roleRow.id, permission_id: permissionIdByKey.get(key)! }))
      .filter((g) => Boolean(g.permission_id));
    if (grants.length > 0) {
      await service.from("role_permissions").insert(grants);
    }

    if (role.name === ownerRoleName) {
      // Owner membership — accepted immediately.
      await service.from("organization_memberships").insert({
        organization_id: org.id,
        user_id: user.id,
        role_id: roleRow.id,
        accepted_at: new Date().toISOString(),
        status: "active",
      });
    }
    // Skip role.isDefault for display; index unused.
    void index;
  }

  await recordAudit(service, {
    organizationId: org.id,
    actorUserId: user.id,
    action: "organization.created",
    resourceType: "organizations",
    resourceId: org.id,
    metadata: { name: org.name, slug: org.slug },
  });

  return org as OrgRow;
}

export async function updateOrganization(
  service: SupabaseClient,
  orgId: string,
  input: Partial<OrganizationInput>,
): Promise<OrgRow | null> {
  const updates: Record<string, unknown> = {};
  for (const key of ["name", "legal_name", "hospitality_type", "phone", "email", "address", "city", "postal_code", "country"] as const) {
    if (key in input) {
      const v = input[key];
      updates[key] = v === "" ? null : v;
    }
  }
  if ("slug" in input && input.slug) updates.slug = slugify(input.slug);
  if (Object.keys(updates).length === 0) return getOrganization(service, orgId);

  const { data, error } = await service
    .from("organizations")
    .update(updates)
    .eq("id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as OrgRow;
}
