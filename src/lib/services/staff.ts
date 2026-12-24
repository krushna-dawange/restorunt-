import type { SupabaseClient } from "@supabase/supabase-js";
import { randomBytes, createHash } from "node:crypto";
import { recordAudit } from "./audit";
import type { CurrentUser } from "@/lib/auth/context";
import type { InvitationInput } from "@/lib/validation/schemas";

export type MemberRow = {
  id: string;
  user_id: string;
  organization_id: string;
  role_id: string | null;
  status: string;
  accepted_at: string | null;
  suspended_at: string | null;
  suspended_reason: string | null;
  email: string | null;
  full_name: string | null;
  role_name: string | null;
  role_is_system: boolean | null;
};

export type InvitationRow = {
  id: string;
  organization_id: string;
  outlet_id: string | null;
  email: string;
  role_id: string | null;
  invited_by: string | null;
  status: "pending" | "accepted" | "expired" | "revoked";
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  role_name: string | null;
};

export async function listOrgMembers(
  service: SupabaseClient,
  orgId: string,
): Promise<MemberRow[]> {
  const { data: memberships, error } = await service
    .from("organization_memberships")
    .select(
      "id, user_id, organization_id, role_id, status, accepted_at, suspended_at, suspended_reason",
    )
    .eq("organization_id", orgId)
    .order("created_at");
  if (error) throw new Error(error.message);

  if (!memberships || memberships.length === 0) return [];

  const userIds = memberships.map((m) => m.user_id);
  const roleIds = memberships.map((m) => m.role_id).filter((id): id is string => Boolean(id));

  const [{ data: profiles }, { data: roles }] = await Promise.all([
    userIds.length
      ? service.from("profiles").select("id, email, full_name").in("id", userIds)
      : Promise.resolve({ data: [] } as const),
    roleIds.length
      ? service.from("roles").select("id, name, is_system").in("id", roleIds)
      : Promise.resolve({ data: [] } as const),
  ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const roleMap = new Map((roles ?? []).map((r) => [r.id, r]));

  return memberships.map((m) => ({
    id: m.id,
    user_id: m.user_id,
    organization_id: m.organization_id,
    role_id: m.role_id,
    status: m.status,
    accepted_at: m.accepted_at,
    suspended_at: m.suspended_at,
    suspended_reason: m.suspended_reason,
    email: profileMap.get(m.user_id)?.email ?? null,
    full_name: profileMap.get(m.user_id)?.full_name ?? null,
    role_name: (m.role_id && roleMap.get(m.role_id)?.name) ?? null,
    role_is_system: (m.role_id && roleMap.get(m.role_id)?.is_system) ?? null,
  }));
}

function generateInviteToken(): string {
  return randomBytes(24).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function inviteStaff(
  service: SupabaseClient,
  orgId: string,
  user: CurrentUser,
  input: InvitationInput,
): Promise<{ invitation: InvitationRow; rawToken: string; inviteUrl?: string }> {
  const { data: existing } = await service
    .from("invitations")
    .select("id")
    .eq("organization_id", orgId)
    .eq("status", "pending")
    .ilike("email", input.email.toLowerCase())
    .maybeSingle();

  if (existing) {
    throw new Error("A pending invitation already exists for this email");
  }

  // Never trust a role id from the client — verify it belongs to the org.
  if (input.role_id) {
    const { data: role } = await service
      .from("roles")
      .select("id")
      .eq("id", input.role_id)
      .eq("organization_id", orgId)
      .maybeSingle();
    if (!role) throw new Error("Role not found in this organization");
  }

  // Never trust an outlet id from the client — verify it belongs to the org.
  if (input.outlet_id) {
    const { data: outlet } = await service
      .from("outlets")
      .select("id")
      .eq("id", input.outlet_id)
      .eq("organization_id", orgId)
      .maybeSingle();
    if (!outlet) throw new Error("Outlet not found in this organization");
  }

  const rawToken = generateInviteToken();
  const tokenHash = hashInviteToken(rawToken);
  const { data, error } = await service
    .from("invitations")
    .insert({
      organization_id: orgId,
      outlet_id: input.outlet_id ?? null,
      email: input.email.toLowerCase(),
      role_id: input.role_id ?? null,
      invited_by: user.id,
      token_hash: tokenHash,
      status: "pending",
      expires_at: new Date(Date.now() + input.expires_hours * 3600 * 1000).toISOString(),
    })
    .select("id, organization_id, outlet_id, email, role_id, invited_by, status, expires_at, created_at, accepted_at, revoked_at")
    .single();
  if (error) throw new Error(error.message);

  let roleName: string | null = null;
  if (data.role_id) {
    const { data: role } = await service.from("roles").select("name").eq("id", data.role_id).maybeSingle();
    roleName = role?.name ?? null;
  }

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "staff.invited",
    resourceType: "invitations",
    resourceId: data.id,
    metadata: { email: data.email, role_id: data.role_id },
  });

  return {
    invitation: {
      id: data.id,
      organization_id: data.organization_id,
      outlet_id: data.outlet_id,
      email: data.email,
      role_id: data.role_id,
      invited_by: data.invited_by,
      status: data.status,
      expires_at: data.expires_at,
      accepted_at: data.accepted_at,
      revoked_at: data.revoked_at,
      created_at: data.created_at,
      role_name: roleName,
    },
    rawToken,
    inviteUrl: `/join/${rawToken}`,
  };
}

export async function listInvitations(
  service: SupabaseClient,
  orgId: string,
): Promise<InvitationRow[]> {
  const { data, error } = await service
    .from("invitations")
    .select("id, organization_id, outlet_id, email, role_id, invited_by, status, expires_at, accepted_at, revoked_at, created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const roleIds = [...new Set((data ?? []).map((i) => i.role_id).filter((id): id is string => Boolean(id)))];
  const roleMap = new Map<string, string>();
  if (roleIds.length > 0) {
    const { data: roles } = await service.from("roles").select("id, name").in("id", roleIds);
    (roles ?? []).forEach((r) => roleMap.set(r.id, r.name));
  }

  return (data ?? []).map((i) => ({
    id: i.id,
    organization_id: i.organization_id,
    outlet_id: i.outlet_id,
    email: i.email,
    role_id: i.role_id,
    invited_by: i.invited_by,
    status: i.status,
    expires_at: i.expires_at,
    accepted_at: i.accepted_at,
    revoked_at: i.revoked_at,
    created_at: i.created_at,
    role_name: i.role_id ? roleMap.get(i.role_id) ?? null : null,
  }));
}

export async function revokeInvitation(
  service: SupabaseClient,
  orgId: string,
  inviteId: string,
): Promise<InvitationRow | null> {
  const { data, error } = await service
    .from("invitations")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("organization_id", orgId)
    .eq("status", "pending")
    .select("id, organization_id, outlet_id, email, role_id, invited_by, status, expires_at, accepted_at, revoked_at, created_at")
    .single();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { ...data, role_name: null };
}

export async function acceptInvitation(
  service: SupabaseClient,
  user: CurrentUser,
  token: string,
): Promise<{ ok: true; orgName: string } | { ok: false; reason: string }> {
  const tokenHash = hashInviteToken(token);

  const { data: invite, error } = await service
    .from("invitations")
    .select("id, organization_id, outlet_id, email, role_id, status, expires_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (error || !invite) return { ok: false, reason: "This invitation link is invalid." };

  if (invite.status !== "pending") return { ok: false, reason: "This invitation has already been used." };
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    await service.from("invitations").update({ status: "expired" }).eq("id", invite.id);
    return { ok: false, reason: "This invitation has expired. Please request a new one." };
  }

  // The invitation must match the authenticated user — by email.
  if (!user.email || user.email.toLowerCase() !== invite.email.toLowerCase()) {
    return { ok: false, reason: "This invitation was sent to a different email address." };
  }

  // Accept: ensure an owner-scoped membership exists.
  const { data: existing } = await service
    .from("organization_memberships")
    .select("id, role_id, accepted_at, status")
    .eq("organization_id", invite.organization_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing && existing.accepted_at) {
    await service.from("invitations").update({ status: "accepted", accepted_at: new Date().toISOString() }).eq("id", invite.id);
    return { ok: true, orgName: "" };
  }

  await service.from("organization_memberships").upsert(
    {
      organization_id: invite.organization_id,
      user_id: user.id,
      role_id: invite.role_id,
      accepted_at: new Date().toISOString(),
      status: "active",
    },
    { onConflict: "organization_id,user_id" },
  );

  await service.from("invitations").update({ status: "accepted", accepted_at: new Date().toISOString() }).eq("id", invite.id);

  // Outlet assignment when provided.
  if (invite.outlet_id) {
    await service.from("outlet_memberships").upsert(
      {
        organization_id: invite.organization_id,
        outlet_id: invite.outlet_id,
        user_id: user.id,
        role_id: invite.role_id,
      },
      { onConflict: "outlet_id,user_id" },
    );
  }

  await recordAudit(service, {
    organizationId: invite.organization_id,
    actorUserId: user.id,
    action: "staff.invitation_accepted",
    resourceType: "invitations",
    resourceId: invite.id,
  });

  // Best-effort organization name for the UI (service client).
  const { data: org } = await service
    .from("organizations")
    .select("name")
    .eq("id", invite.organization_id)
    .maybeSingle();

  return { ok: true, orgName: org?.name ?? "" };
}

export async function setMemberStatus(
  service: SupabaseClient,
  orgId: string,
  membershipId: string,
  status: "active" | "suspended",
  reason?: string,
): Promise<Record<string, unknown> | null> {
  const { data, error } = await service
    .from("organization_memberships")
    .update({
      status,
      suspended_at: status === "suspended" ? new Date().toISOString() : null,
      suspended_reason: status === "suspended" ? reason ?? null : null,
    })
    .eq("id", membershipId)
    .eq("organization_id", orgId)
    .select("id, status")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function changeMemberRole(
  service: SupabaseClient,
  orgId: string,
  membershipId: string,
  roleId: string | null,
): Promise<Record<string, unknown> | null> {
  const { data, error } = await service
    .from("organization_memberships")
    .update({ role_id: roleId })
    .eq("id", membershipId)
    .eq("organization_id", orgId)
    .select("id, role_id")
    .single();
  if (error) throw new Error(error.message);
  return data;
}
