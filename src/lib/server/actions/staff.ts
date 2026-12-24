"use server";

import { invitationSchema } from "@/lib/validation/schemas";
import { inviteStaff, revokeInvitation, changeMemberRole, setMemberStatus, acceptInvitation } from "@/lib/services/staff";
import { guardedAction, type ActionResult } from "./helpers";

export async function inviteStaffAction(
  rawInput: unknown,
): Promise<ActionResult<{ invitationId: string; rawToken: string; inviteUrl: string | null }>> {
  let parsed;
  try {
    parsed = invitationSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "staff.invite" },
    async ({ user, org, service }) => {
      const result = await inviteStaff(service, org.id, user, parsed);
      return {
        invitationId: result.invitation.id,
        rawToken: result.rawToken,
        inviteUrl: result.inviteUrl ?? null,
      };
    },
  );
}

export async function revokeInvitationAction(
  inviteId: string,
): Promise<ActionResult<{ inviteId: string }>> {
  return guardedAction(
    { permission: "staff.invite" },
    async ({ org, service }) => {
      const row = await revokeInvitation(service, org.id, inviteId);
      if (!row) throw new Error("Invitation not found");
      return { inviteId: row.id };
    },
  );
}

export async function changeMemberRoleAction(
  membershipId: string,
  roleId: string | null,
): Promise<ActionResult<{ membershipId: string }>> {
  return guardedAction(
    { permission: "staff.update" },
    async ({ org, service }) => {
      if (roleId) {
        const { data: role } = await service
          .from("roles")
          .select("id")
          .eq("id", roleId)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (!role) throw new Error("Role not found in this organization");
      }
      await changeMemberRole(service, org.id, membershipId, roleId);
      return { membershipId };
    },
  );
}

export async function setMemberStatusAction(
  membershipId: string,
  status: "active" | "suspended",
  reason?: string,
): Promise<ActionResult<{ membershipId: string; status: string }>> {
  return guardedAction(
    { permission: "staff.suspend" },
    async ({ org, service }) => {
      const row = await setMemberStatus(service, org.id, membershipId, status, reason);
      if (!row) throw new Error("Member not found");
      return { membershipId, status };
    },
  );
}

export async function acceptInviteAction(
  rawToken: string,
): Promise<ActionResult<{ orgName: string; slug: string }>> {
  const { getCurrentUser, ORG_SLUG_COOKIE } = await import("@/lib/auth/context");
  const { createPrivilegedServerSupabaseClient } = await import("@/lib/supabase/server");
  const { UnauthorizedError } = await import("@/lib/auth/context");
  const { cookies } = await import("next/headers");

  try {
    const user = await getCurrentUser();
    if (!user) {
      return { ok: false, error: "You must be signed in" };
    }
    const service = await createPrivilegedServerSupabaseClient();
    const result = await acceptInvitation(service, user, rawToken);
    if (!result.ok) return { ok: false, error: result.reason };

    // Resolve the org the user just joined, so the app remembers it.
    const { data: membership } = await service
      .from("organization_memberships")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("accepted_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    let orgName = result.orgName;
    let slug = "";
    if (membership) {
      const { data: org } = await service
        .from("organizations")
        .select("name, slug")
        .eq("id", membership.organization_id)
        .maybeSingle();
      if (org) {
        orgName = org.name;
        slug = org.slug;
        const cookieStore = await cookies();
        cookieStore.set(ORG_SLUG_COOKIE, org.slug, {
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
          sameSite: "lax",
        });
      }
    }
    return { ok: true, data: { orgName, slug } };
  } catch (err) {
    if (err instanceof UnauthorizedError) return { ok: false, error: err.message };
    return { ok: false, error: err instanceof Error ? err.message : "Something went wrong" };
  }
}
