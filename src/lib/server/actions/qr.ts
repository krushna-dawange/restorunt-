"use server";

import { generateQrToken, revokeQrToken, regenerateQrToken } from "@/lib/services/qr";
import { guardedAction, type ActionResult } from "./helpers";

export async function ensureQrAction(
  tableId: string,
  outletId: string,
): Promise<ActionResult<{ tokenId: string; url: string | null }>> {
  return guardedAction(
    { permission: "qr.manage" },
    async ({ user, org, service }) => {
      const result = await generateQrToken(service, org.id, outletId, tableId, user);
      if (!result.token) throw new Error("QR could not be generated");
      return { tokenId: result.token.id, url: null };
    },
  );
}

export async function revokeQrAction(
  qrTokenId: string,
): Promise<ActionResult<{ tokenId: string; status: string }>> {
  return guardedAction(
    { permission: "qr.manage" },
    async ({ user, org, service }) => {
      const row = await revokeQrToken(service, org.id, qrTokenId, user);
      if (!row) throw new Error("QR token not found");
      return { tokenId: row.id, status: row.status };
    },
  );
}

export async function regenerateQrAction(
  tableId: string,
  outletId: string,
): Promise<ActionResult<{ tokenId: string }>> {
  return guardedAction(
    { permission: "qr.manage" },
    async ({ user, org, service }) => {
      const row = await regenerateQrToken(service, org.id, outletId, tableId, user);
      if (!row) throw new Error("QR could not be regenerated");
      return { tokenId: row.id };
    },
  );
}
