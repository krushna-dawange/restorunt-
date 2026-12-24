import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { safeFetch } from "@/lib/server/safe-fetch";
import { listFloors, listDiningAreas } from "@/lib/services/floors";
import { listOutlets } from "@/lib/services/outlets";
import { FloorsManager } from "./_components/FloorsManager";

export const dynamic = "force-dynamic";

export default async function FloorsPage() {
  const { data, error } = await safeFetch(async ({ org, service }) => {
    const outlets = await listOutlets(service, org.id);
    const activeOutlets = outlets.filter((o) => o.is_active);
    const outletsWithFloors = await Promise.all(
      activeOutlets.map(async (o) => {
        const floors = await listFloors(service, org.id, o.id);
        const areas = await Promise.all(floors.map((f) => listDiningAreas(service, f.id)));
        return { outlet: o, floors: floors.map((f, i) => ({ ...f, areas: areas[i] ?? [] })) };
      }),
    );
    return { outlets, outletsWithFloors };
  });

  return (
    <>
      <PageHeader
        title="Floors & dining areas"
        description="Organize your outlets by floor and area."
      />
      {error || !data ? (
        <Card className="p-6">
          <EmptyState title="Couldn't load floors" body={error ? "The app could not read the database. Migrations may be pending — see docs/database.md." : "Set up your organization first."} />
        </Card>
      ) : (
        <FloorsManager outletOptions={data.outlets.filter((o) => o.is_active).map((o) => ({ id: o.id, name: o.name }))} outletsWithFloors={data.outletsWithFloors} />
      )}
    </>
  );
}
