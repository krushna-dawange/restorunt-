import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify, type OutletInput } from "@/lib/validation/schemas";
import { recordAudit } from "./audit";
import type { CurrentUser } from "@/lib/auth/context";

export type OutletRow = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  code: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  timezone: string;
  currency: string;
  operating_hours: Record<string, string>;
  is_active: boolean;
  created_at: string;
};

export async function listOutlets(service: SupabaseClient, orgId: string): Promise<OutletRow[]> {
  const { data, error } = await service
    .from("outlets")
    .select("*")
    .eq("organization_id", orgId)
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as OutletRow[];
}

export async function getOutlet(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
): Promise<OutletRow | null> {
  const { data, error } = await service
    .from("outlets")
    .select("*")
    .eq("id", outletId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as OutletRow) ?? null;
}

export async function createOutlet(
  service: SupabaseClient,
  orgId: string,
  user: CurrentUser,
  input: OutletInput,
): Promise<OutletRow> {
  const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.name);
  const { data, error } = await service
    .from("outlets")
    .insert({
      organization_id: orgId,
      name: input.name.trim(),
      slug,
      code: input.code.trim().toUpperCase(),
      address: input.address || null,
      phone: input.phone || null,
      email: input.email || null,
      timezone: input.timezone,
      currency: input.currency.toUpperCase(),
      operating_hours: input.operating_hours ?? {},
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "outlet.created",
    resourceType: "outlets",
    resourceId: data.id,
    metadata: { name: data.name, slug: data.slug },
  });
  return data as OutletRow;
}

export async function updateOutlet(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  input: Partial<OutletInput>,
): Promise<OutletRow | null> {
  const updates: Record<string, unknown> = {};
  for (const key of ["name", "address", "phone", "email", "timezone", "currency", "operating_hours"] as const) {
    if (key in input) {
      const v = input[key];
      updates[key] = v === "" ? null : v;
    }
  }
  if ("slug" in input && input.slug) updates.slug = slugify(input.slug);
  if ("currency" in input && typeof input.currency === "string") {
    updates.currency = input.currency.toUpperCase();
  }
  if ("code" in input && typeof input.code === "string") {
    updates.code = input.code.toUpperCase();
  }
  if (Object.keys(updates).length === 0) return getOutlet(service, orgId, outletId);

  const { data, error } = await service
    .from("outlets")
    .update(updates)
    .eq("id", outletId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return (data as OutletRow) ?? null;
}

export async function setOutletActive(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  isActive: boolean,
): Promise<OutletRow | null> {
  const { data, error } = await service
    .from("outlets")
    .update({ is_active: isActive })
    .eq("id", outletId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return (data as OutletRow) ?? null;
}
