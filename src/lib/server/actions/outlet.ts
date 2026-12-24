"use server";

import { outletSchema, outletUpdateSchema } from "@/lib/validation/schemas";
import { createOutlet, updateOutlet, setOutletActive, getOutlet, listOutlets } from "@/lib/services/outlets";
import { guardedAction, type ActionResult } from "./helpers";

export async function listOutletsAction(): Promise<ActionResult<unknown[]>> {
  return guardedAction(
    { permission: "outlet.view" },
    async ({ org, service }) => {
      return listOutlets(service, org.id);
    },
  );
}

export async function getOutletAction(outletId: string): Promise<ActionResult<unknown>> {
  return guardedAction(
    { permission: "outlet.view" },
    async ({ org, service }) => {
      const outlet = await getOutlet(service, org.id, outletId);
      if (!outlet) throw new Error("Outlet not found");
      return outlet;
    },
  );
}

export async function createOutletAction(rawInput: unknown): Promise<ActionResult<{ id: string; name: string }>> {
  let parsed;
  try {
    parsed = outletSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "outlet.manage" },
    async ({ user, org, service }) => {
      const outlet = await createOutlet(service, org.id, user, parsed);
      return { id: outlet.id, name: outlet.name };
    },
  );
}

export async function updateOutletAction(
  rawInput: unknown,
  outletId: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  let parsed;
  try {
    parsed = outletUpdateSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "outlet.manage" },
    async ({ org, service }) => {
      const updated = await updateOutlet(service, org.id, outletId, parsed);
      if (!updated) throw new Error("Outlet not found");
      return { id: updated.id, name: updated.name };
    },
  );
}

export async function setOutletActiveAction(
  outletId: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  return guardedAction(
    { permission: "outlet.manage" },
    async ({ org, service }) => {
      const outlet = await setOutletActive(service, org.id, outletId, isActive);
      if (!outlet) throw new Error("Outlet not found");
      return { id: outlet.id, is_active: outlet.is_active };
    },
  );
}
