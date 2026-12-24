"use server";

import { floorSchema, diningAreaSchema } from "@/lib/validation/schemas";
import { createFloor, updateFloor, setFloorActive, createDiningArea, setDiningAreaActive } from "@/lib/services/floors";
import { guardedAction, type ActionResult } from "./helpers";

export async function createFloorAction(
  rawInput: unknown,
  outletId: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  let parsed;
  try {
    parsed = floorSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "floor.manage" },
    async ({ user, org, service }) => {
      const floor = await createFloor(service, org.id, outletId, user, parsed);
      return { id: floor.id, name: floor.name };
    },
  );
}

export async function updateFloorAction(
  rawInput: unknown,
  floorId: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  let parsed;
  try {
    parsed = floorSchema.partial().parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "floor.manage" },
    async ({ org, service }) => {
      const floor = await updateFloor(service, org.id, floorId, parsed);
      if (!floor) throw new Error("Floor not found");
      return { id: floor.id, name: floor.name };
    },
  );
}

export async function setFloorActiveAction(
  floorId: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  return guardedAction(
    { permission: "floor.manage" },
    async ({ org, service }) => {
      const floor = await setFloorActive(service, org.id, floorId, isActive);
      if (!floor) throw new Error("Floor not found");
      return { id: floor.id, is_active: floor.is_active };
    },
  );
}

export async function createDiningAreaAction(
  rawInput: unknown,
  floorId: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  let parsed;
  try {
    parsed = diningAreaSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "floor.manage" },
    async ({ org, service }) => {
      const area = await createDiningArea(service, org.id, floorId, parsed);
      return { id: area.id, name: area.name };
    },
  );
}

export async function setDiningAreaActiveAction(
  areaId: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  return guardedAction(
    { permission: "floor.manage" },
    async ({ org, service }) => {
      const area = await setDiningAreaActive(service, org.id, areaId, isActive);
      if (!area) throw new Error("Dining area not found");
      return { id: area.id, is_active: area.is_active };
    },
  );
}
