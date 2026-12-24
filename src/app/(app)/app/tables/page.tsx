import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { CoralButton } from "@/components/ui/Button";
import { safeFetch } from "@/lib/server/safe-fetch";
import { listTables } from "@/lib/services/tables";
import { listOutlets } from "@/lib/services/outlets";
import { TABLE_STATUS_META } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function TablesPage() {
  const { data, error } = await safeFetch(async ({ org, service }) => {
    const outlets = await listOutlets(service, org.id).then((o) => o.filter((x) => x.is_active));
    const activeOutlets = outlets;
    const tablesByOutlet = await Promise.all(
      activeOutlets.map(async (o) => ({
        outlet: o,
        tables: await listTables(service, org.id, o.id),
      })),
    );
    return { tablesByOutlet, outlets: activeOutlets };
  });

  return (
    <>
      <PageHeader
        title="Tables"
        description="Your table inventory by outlet. Click a table to edit it or generate its QR code."
        actions={
          <Link href="/app/tables/new">
            <CoralButton size="sm">Add table</CoralButton>
          </Link>
        }
      />
      {error || !data ? (
        <Card className="p-6">
          <EmptyState title="Couldn't load tables" body={error ? "The app could not read the database. Migrations may be pending — see docs/database.md." : "Set up your outlets first."} />
        </Card>
      ) : data.tablesByOutlet.length === 0 ? (
        <EmptyState title="No outlets yet" body="Create an outlet first, then add tables to it." />
      ) : (
        <div className="space-y-4">
          {data.tablesByOutlet.map(({ outlet, tables }) => (
            <Card key={outlet.id} className="p-5">
              <h2 className="text-base font-semibold text-charcoal-900">{outlet.name}</h2>
              {tables.length === 0 ? (
                <p className="mt-2 text-sm text-charcoal-700">No tables yet.</p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {tables.map((table) => {
                    const meta = TABLE_STATUS_META[table.status as keyof typeof TABLE_STATUS_META];
                    return (
                      <Link
                        key={table.id}
                        href={`/app/tables/${table.id}/edit`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-ivory-200 bg-ivory-50/50 px-3 py-2.5 transition hover:border-plum-300 hover:bg-white"
                      >
                        <div>
                          <p className="font-medium text-charcoal-900">{table.table_number}</p>
                          <p className="text-xs text-charcoal-700">
                            {table.seating_capacity} seats · {table.shape}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge tone={meta?.tone ?? "neutral"}>
                            {meta?.label ?? table.status}
                          </Badge>
                          <span className="text-[10px] text-charcoal-700/70">QR</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
