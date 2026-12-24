"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, OutlineButton } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { ensureQrAction, revokeQrAction, regenerateQrAction } from "@/lib/server/actions/qr";

export function QRManager({
  tableId,
  outletId,
  active,
  qrImage,
  url,
  tableNumber,
  outletSlug,
  qrId,
}: {
  tableId: string;
  outletId: string;
  active: boolean;
  qrImage: string | null;
  url: string | null;
  tableNumber: string;
  outletSlug: string | null;
  qrId: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function ensure() {
    setPending("ensure");
    setError(null);
    try {
      const result = await ensureQrAction(tableId, outletId);
      if (!result.ok) { setError(result.error); return; }
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  async function revoke() {
    if (!qrId) return;
    setPending("revoke");
    setError(null);
    try {
      const result = await revokeQrAction(qrId);
      if (!result.ok) { setError(result.error); return; }
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  async function regenerate() {
    setPending("regenerate");
    setError(null);
    try {
      const result = await regenerateQrAction(tableId, outletId);
      if (!result.ok) { setError(result.error); return; }
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  async function download() {
    if (!qrImage || !url) return;
    const a = document.createElement("a");
    a.href = qrImage;
    a.download = `qr-${outletSlug ?? "outlet"}-${tableNumber}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-charcoal-900">QR code</h2>
          <Badge tone={active ? "sage" : "neutral"}>{active ? "Active" : "Inactive"}</Badge>
        </div>
        <div className="mt-4 flex items-center justify-center">
          {qrImage ? (
            <img src={qrImage} alt="QR code" width={320} height={320} className="rounded-lg border border-ivory-200" />
          ) : (
            <p className="text-sm text-charcoal-700">No QR code generated yet.</p>
          )}
        </div>
        {url ? (
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-wide text-charcoal-700">Customer URL</p>
            <a href={url} target="_blank" rel="noreferrer" className="mt-1 block break-all rounded-lg border border-ivory-200 bg-ivory-50 px-3 py-2 font-mono text-xs text-charcoal-800">
              {url}
            </a>
          </div>
        ) : null}
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-charcoal-900">Actions</h2>
        {error ? <div className="mt-3"><Alert tone="error">{error}</Alert></div> : null}
        <div className="mt-4 space-y-2">
          {!active ? (
            <Button onClick={ensure} disabled={pending !== null} className="w-full">
              {pending === "ensure" ? "Generating…" : "Generate QR code"}
            </Button>
          ) : (
            <Button onClick={download} disabled={pending !== null} className="w-full">
              Download PNG
            </Button>
          )}
          {active ? (
            <>
              <OutlineButton onClick={regenerate} disabled={pending !== null} className="w-full">
                {pending === "regenerate" ? "Regenerating…" : "Regenerate (revoke current)"}
              </OutlineButton>
              <OutlineButton onClick={revoke} disabled={pending !== null} className="w-full">
                {pending === "revoke" ? "Revoking…" : "Revoke QR code"}
              </OutlineButton>
            </>
          ) : null}
          <p className="pt-2 text-xs leading-relaxed text-charcoal-700">
            QR codes are unique per table and rotate over time. Regenerating revokes the previous code so a lost or printed-out of date tile stops working.
          </p>
        </div>
      </Card>

      <Card className="p-6 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-charcoal-900">Print preview</h2>
          <OutlineButton size="sm" onClick={() => window.print()}>Print</OutlineButton>
        </div>
        <div className="mt-4 grid place-items-center">
          <div className="print-preview max-w-sm rounded-2xl border-2 border-charcoal-900 p-6 text-center">
            {qrImage ? (
              <img src={qrImage} alt="QR code" width={220} height={220} className="mx-auto rounded" />
            ) : null}
            <p className="mt-3 font-display text-2xl font-bold text-charcoal-900">Table {tableNumber}</p>
            <p className="mt-1 text-xs text-charcoal-700">Scan to view the menu</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
