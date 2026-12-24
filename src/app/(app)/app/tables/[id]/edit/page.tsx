import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { Card } from "@/components/ui/Card";
import { getCurrentUser, getCurrentOrgContext } from "@/lib/auth/context";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import { getTable } from "@/lib/services/tables";
import { listOutlets } from "@/lib/services/outlets";
import { listFloors, listDiningAreas } from "@/lib/services/floors";
import { TableEditForm } from "./_components/TableEditForm";

export const dynamic = "force-dynamic";

export default async function EditTablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const context = await getCurrentOrgContext().catch(() => null);
  if (!context) redirect("/app/organization");

  const service = await createPrivilegedServerSupabaseClient();
  const table = await getTable(service, context.org.id, id).catch(() => null);
  if (!table) notFound();

  const outlets = await listOutlets(service, context.org.id).then((o) => o.filter((x) => x.is_active));
  const outlet = outlets.find((o) => o.id === table.outlet_id);
  const floors = outlet ? await listFloors(service, context.org.id, outlet.id) : [];
  const floorAreas = await Promise.all(floors.map((f) => listDiningAreas(service, f.id)));
  const areas = floors.flatMap((_, i) => floorAreas[i] ?? []);

  return (
    <>
      <PageHeader
        title={`Table ${table.table_number}`}
        description={outlet ? `In ${outlet.name}` : undefined}
      />
      <Card className="p-5">
        <TableEditForm table={table} floors={floors.map((f) => ({ id: f.id, name: f.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, floor_id: a.floor_id }))} />
      </Card>
      <div className="mt-4 flex gap-2">
        <Link href="/app/tables" className="text-sm text-plum-600 underline-offset-4 hover:underline">← All tables</Link>
        <Link href={`/app/qr/table/${table.id}`} className="text-sm text-plum-600 underline-offset-4 hover:underline">QR code →</Link>
      </div>
    </>
  );
}
