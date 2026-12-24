import { notFound, redirect } from "next/navigation";
import { getCurrentUser, getCurrentOrgContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/app/PageHeader";
import { Card } from "@/components/ui/Card";
import { getOutlet } from "@/lib/services/outlets";
import { getTable } from "@/lib/services/tables";
import { getQrForTable } from "@/lib/services/qr";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import { qrDataUrl } from "@/lib/qr/render";
import { buildQrUrl } from "@/lib/qr/token";
import { QRManager } from "./_components/QRManager";

export const dynamic = "force-dynamic";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export default async function TableQrPage({ params }: { params: Promise<{ tableId: string }> }) {
  const { tableId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const context = await getCurrentOrgContext().catch(() => null);
  if (!context) redirect("/app/organization");

  const service = await createPrivilegedServerSupabaseClient();
  const table = await getTable(service, context.org.id, tableId).catch(() => null);
  if (!table) notFound();

  const outlet = await getOutlet(service, context.org.id, table.outlet_id).catch(() => null);
  const qr = await getQrForTable(service, context.org.id, table.id).catch(() => null);

  const activeToken = qr && qr.status === "active" ? qr : null;
  const url = outlet && activeToken ? buildQrUrl(APP_URL, outlet.slug, activeToken.token) : null;
  const qrImage = url ? await qrDataUrl(url, 320) : null;

  return (
    <>
      <PageHeader
        title={`QR — Table ${table.table_number}`}
        description={outlet ? `Outlet: ${outlet.name} · slug: ${outlet.slug}` : "Outlet not found"}
      />
      <QRManager
        tableId={table.id}
        outletId={table.outlet_id}
        active={!!activeToken}
        qrImage={qrImage}
        url={url}
        tableNumber={table.table_number}
        outletSlug={outlet?.slug ?? null}
        qrId={activeToken?.id ?? null}
      />
    </>
  );
}
