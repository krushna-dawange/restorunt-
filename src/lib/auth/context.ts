import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabaseClient, createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string | null;
};

/**
 * Fetch the authenticated user from the server-side session.
 * Returns null when unauthenticated — does NOT redirect.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return {
      id: user.id,
      email: user.email ?? null,
      fullName: (user.user_metadata as { full_name?: string } | undefined)?.full_name ?? null,
    };
  } catch {
    return null;
  }
}

/** For server components: redirects to /login when unauthenticated. */
export async function requireUserPage(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For server actions: throws when unauthenticated. */
export class UnauthorizedError extends Error {
  constructor(message = "You must be signed in") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function requireUserAction(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export const ORG_SLUG_COOKIE = "current-org-slug";

export type OrgContext = {
  org: {
    id: string;
    name: string;
    slug: string;
    hospitality_type: string | null;
  };
  membership: {
    id: string;
    userId: string;
    status: string;
    roleId: string | null;
  };
  role: {
    id: string;
    name: string;
    isDefault: boolean;
    isSystem: boolean;
    permissions: string[];
  } | null;
};

/**
 * Resolve the organization context for the current user. The org slug comes
 * from a cookie (client hint, never trusted) and is verified against the
 * user's accepted memberships on the server.
 *
 * Returns null when the user has no usable org — callers should render a
 * "no organization" state or create one.
 */
export async function getCurrentOrgContext(): Promise<OrgContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const cookieStore = await cookies();
  const cookieSlug = cookieStore.get(ORG_SLUG_COOKIE)?.value;

  const service = await createPrivilegedServerSupabaseClient();

  // Load accepted memberships via the service client (server-side only).
  const { data: memberships, error } = await service
    .from("organization_memberships")
    .select("id, organization_id, user_id, role_id, status, accepted_at")
    .eq("user_id", user.id)
    .not("accepted_at", "is", null)
    .eq("status", "active");

  if (error || !memberships || memberships.length === 0) return null;

  const orgIds = memberships.map((m) => m.organization_id);
  const { data: orgs } = await service
    .from("organizations")
    .select("id, name, slug, hospitality_type")
    .in("id", orgIds);

  if (!orgs || orgs.length === 0) return null;

  // Prefer the cookie org; otherwise the first accepted one.
  const org =
    orgs.find((o) => o.slug === cookieSlug) ??
    orgs[0];
  const membership = memberships.find((m) => m.organization_id === org.id);
  if (!membership || !org) return null;

  // Load role with its permission keys.
  let role: OrgContext["role"] = null;
  if (membership.role_id) {
    const { data: roleRow } = await service
      .from("roles")
      .select("id, name, is_default, is_system")
      .eq("id", membership.role_id)
      .single();

    if (roleRow) {
      const { data: rp } = await service
        .from("role_permissions")
        .select("permission_id")
        .eq("role_id", roleRow.id);
      const permissionIds = (rp ?? []).map((r) => r.permission_id);
      let permissions: string[] = [];
      if (permissionIds.length > 0) {
        const { data: perms } = await service
          .from("permissions")
          .select("key")
          .in("id", permissionIds);
        permissions = (perms ?? []).map((p) => p.key);
      }
      role = {
        id: roleRow.id,
        name: roleRow.name,
        isDefault: roleRow.is_default,
        isSystem: roleRow.is_system,
        permissions,
      };
    }
  }

  return {
    org: { id: org.id, name: org.name, slug: org.slug, hospitality_type: org.hospitality_type },
    membership: {
      id: membership.id,
      userId: membership.user_id,
      status: membership.status,
      roleId: membership.role_id,
    },
    role,
  };
}

/** For server components: redirect to login/onboarding when missing. */
export async function requireOrgContext(): Promise<{
  user: CurrentUser;
  context: OrgContext;
}> {
  const user = await requireUserPage();
  const context = await getCurrentOrgContext();
  if (!context) redirect("/app/organization");
  return { user, context };
}

export function hasPermission(context: OrgContext, key: string): boolean {
  if (!context.role) return false;
  return context.role.permissions.includes(key);
}

export function isPrivileged(context: OrgContext): boolean {
  return hasPermission(context, "org.manage") || hasPermission(context, "staff.invite");
}
