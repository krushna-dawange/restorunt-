"use server";

import { cookies } from "next/headers";
import { organizationSchema, organizationUpdateSchema } from "@/lib/validation/schemas";
import { ORG_SLUG_COOKIE } from "@/lib/auth/context";
import { createOrganization, updateOrganization } from "@/lib/services/orgs";
import { guardedAction, type ActionResult } from "./helpers";

export async function createOrganizationAction(
  rawInput: unknown,
): Promise<ActionResult<{ id: string; slug: string; name: string }>> {
  let parsed;
  try {
    parsed = organizationSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { allowNoOrg: true },
    async ({ user, service }) => {
      const org = await createOrganization(service, user, parsed);
      const cookieStore = await cookies();
      cookieStore.set(ORG_SLUG_COOKIE, org.slug, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        sameSite: "lax",
      });
      return { id: org.id, slug: org.slug, name: org.name };
    },
  );
}

export async function updateOrganizationAction(
  rawInput: unknown,
  orgId: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  let parsed;
  try {
    parsed = organizationUpdateSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "org.manage" },
    async ({ org, service }) => {
      if (org.id !== orgId) {
        throw new Error("You do not have access to this organization");
      }
      const updated = await updateOrganization(service, orgId, parsed);
      if (!updated) throw new Error("Organization not found");
      return { id: updated.id, name: updated.name };
    },
  );
}
