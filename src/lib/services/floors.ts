import type { SupabaseClient } from "@supabase/supabase-js";
import { recordAudit } from "./audit";
import type { CurrentUser } from "@/lib/auth/context";
import type { FloorInput, DiningAreaInput } from "@/lib/validation/schemas";

export type FloorRow = {
  id: string;
  organization_id: string;
  outlet_id: string;
  name: string;
  code: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export type DiningAreaRow = {
  id: string;
  organization_id: string;
  floor_id: string;
  name: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
};

export async function listFloors(service: SupabaseClient, orgId: string, outletId?: string): Promise<FloorRow[]> {
  let q = service.from("floors").select("*").eq("organization_id", orgId);
  if (outletId) q = q.eq("outlet_id", outletId);
  const { data, error } = await q.order("sort_order").order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as FloorRow[];
}

export async function createFloor(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  user: CurrentUser,
  input: FloorInput,
): Promise<FloorRow> {
  const { data, error } = await service
    .from("floors")
    .insert({
      organization_id: orgId,
      outlet_id: outletId,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      sort_order: input.sort_order ?? 0,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "floor.created",
    resourceType: "floors",
    resourceId: data.id,
    metadata: { name: data.name, code: data.code },
  });
  return data as FloorRow;
}

export async function updateFloor(
  service: SupabaseClient,
  orgId: string,
  floorId: string,
  input: Partial<FloorInput>,
): Promise<FloorRow | null> {
  const updates: Record<string, unknown> = {};
  for (const key of ["name", "code", "sort_order"] as const) {
    if (key in input) updates[key] = input[key];
  }
  if ("code" in input && typeof input.code === "string") updates.code = input.code.toUpperCase();
  if (Object.keys(updates).length === 0) return null;

  const { data, error } = await service
    .from("floors")
    .update(updates)
    .eq("id", floorId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as FloorRow;
}

export async function setFloorActive(
  service: SupabaseClient,
  orgId: string,
  floorId: string,
  isActive: boolean,
): Promise<FloorRow | null> {
  const { data, error } = await service
    .from("floors")
    .update({ is_active: isActive })
    .eq("id", floorId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as FloorRow;
}

export async function listDiningAreas(service: SupabaseClient, floorId: string): Promise<DiningAreaRow[]> {
  const { data, error } = await service
    .from("dining_areas")
    .select("*")
    .eq("floor_id", floorId)
    .order("display_order");
  if (error) throw new Error(error.message);
  return (data ?? []) as DiningAreaRow[];
}

export async function createDiningArea(
  service: SupabaseClient,
  orgId: string,
  floorId: string,
  input: DiningAreaInput,
): Promise<DiningAreaRow> {
  const { data, error } = await service
    .from("dining_areas")
    .insert({
      organization_id: orgId,
      floor_id: floorId,
      name: input.name.trim(),
      display_order: input.display_order ?? 0,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as DiningAreaRow;
}

export async function setDiningAreaActive(
  service: SupabaseClient,
  orgId: string,
  areaId: string,
  isActive: boolean,
): Promise<DiningAreaRow | null> {
  const { data, error } = await service
    .from("dining_areas")
    .update({ is_active: isActive })
    .eq("id", areaId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as DiningAreaRow;
}
