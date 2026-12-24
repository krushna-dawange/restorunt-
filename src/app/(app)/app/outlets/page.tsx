import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { safeFetch } from "@/lib/server/safe-fetch";
import { listOutlets } from "@/lib/services/outlets";
import { CoralButton, OutlineButton } from "@/components/ui/Button";
import { OutletForm } from "./_components/OutletForm";

export const dynamic = "force-dynamic";

export default async function OutletsPage() {
  const { data, error, user } = await safeFetch(async ({ org, service }) => {
    const outlets = await listOutlets(service, org.id);
    return { outlets };
  });

  return (
    <>
      <PageHeader
        title="Outlets"
        description="Create and manage your outlets. Each outlet has its own slug, timezone and QR destinations."
      />
      {error || !data ? (
        <Card className="p-6">
          <EmptyState
            title="Couldn't load outlets"
            body={error ? "The app could not read the database. Migrations may be pending — see docs/database.md." : "Set up your organization first."}
            action={
              <Link href="/app/organization">
                <CoralButton size="sm">Go to organization</CoralButton>
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {data.outlets.length === 0 ? (
              <EmptyState title="No outlets yet" body="Create your first outlet below." />
            ) : (
              data.outlets.map((outlet) => (
                <Card key={outlet.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-charcoal-900">{outlet.name}</p>
                    <p className="mt-0.5 text-xs text-charcoal-700">
                      {outlet.code} · {outlet.timezone} · {outlet.currency}
                      {outlet.address ? ` · ${outlet.address}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={outlet.is_active ? "sage" : "neutral"}>{outlet.is_active ? "Active" : "Inactive"}</Badge>
                    <Link href={`/app/outlets/${outlet.id}/edit`}>
                      <OutlineButton size="sm">Edit</OutlineButton>
                    </Link>
                  </div>
                </Card>
              ))
            )}
          </div>
          <Card className="mt-6 p-5">
            <h2 className="font-semibold text-charcoal-900">Add outlet</h2>
            <p className="mt-1 text-xs text-charcoal-700">Each outlet gets its own slug and QR destinations.</p>
            <OutletForm />
          </Card>
        </>
      )}
    </>
  );
}
