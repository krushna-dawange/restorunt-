import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { safeFetch } from "@/lib/server/safe-fetch";
import { CoralButton, PrimaryButton } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { data, error } = await safeFetch(async ({ org, service }) => {
    const [outlets, staff, tables, pendingInvites, floors] = await Promise.all([
      service.from("outlets").select("id, name, code, is_active").eq("organization_id", org.id),
      service
        .from("organization_memberships")
        .select("id, status")
        .eq("organization_id", org.id),
      service.from("tables").select("id, status, is_active").eq("organization_id", org.id),
      service.from("invitations").select("id").eq("organization_id", org.id).eq("status", "pending"),
      service.from("floors").select("id").eq("organization_id", org.id),
    ]);

    return {
      counts: {
        outlets: outlets.data?.length ?? 0,
        staff: (staff.data ?? []).filter((m) => m.status === "active").length,
        tables: (tables.data ?? []).filter((t) => t.is_active).length,
        pendingInvites: pendingInvites.data?.length ?? 0,
        floors: floors.data?.length ?? 0,
      },
    };
  });

  const counts = data?.counts ?? null;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="A snapshot of your hospitality workspace."
        actions={
          <Link href="/app/organization">
            <CoralButton size="sm">Manage organization</CoralButton>
          </Link>
        }
      />

      {error || !counts ? (
        <Card className="p-6">
          <EmptyState
            title={error ? "Couldn't load the dashboard" : "No organization yet"}
            body={
              error
                ? "The app could not read its database. Migrations may be pending — see docs/database.md."
                : "Create your organization to start setting up your hospitality operation."
            }
            action={
              <Link href="/app/organization">
                <PrimaryButton size="sm">Set up organization</PrimaryButton>
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Outlets" value={counts.outlets} href="/app/outlets" />
            <StatCard label="Staff" value={counts.staff} href="/app/staff" />
            <StatCard label="Floor plans & tables" value={counts.tables} href="/app/tables" />
            <StatCard label="Pending invitations" value={counts.pendingInvites} href="/app/staff/invitations" badgeTone="amber" />
          </div>

          <Card className="mt-6 p-6">
            <h2 className="text-lg font-semibold text-charcoal-900">Getting started</h2>
            <p className="mt-1 text-sm text-charcoal-700">
              Set up your business before your first service. The order that matters:
            </p>
            <ol className="mt-3 space-y-2 text-sm text-charcoal-700">
              <Step n={1} text="Profile organization and branding" href="/app/organization" />
              <Step n={2} text="Create your first outlet" href="/app/outlets" />
              <Step n={3} text="Invite staff and assign roles" href="/app/staff/invitations" />
              <Step n={4} text="Design floors and tables" href="/app/tables" />
              <Step n={5} text="Generate QR codes for dining tables" href="/app/qr" />
            </ol>
          </Card>
        </>
      )}
    </>
  );
}

function StatCard({
  label,
  value,
  href,
  badgeTone = "plum",
}: {
  label: string;
  value: number;
  href: string;
  badgeTone?: "plum" | "coral" | "sage" | "amber" | "neutral" | "blue";
}) {
  return (
    <Link href={href}>
      <Card className="group p-5 transition hover:border-plum-300 hover:shadow-md">
        <div className="flex items-start justify-between">
          <p className="text-sm text-charcoal-700">{label}</p>
          <Badge tone={badgeTone}>{value}</Badge>
        </div>
        <p className="mt-6 text-3xl font-bold text-charcoal-900">{value}</p>
        <p className="mt-1 text-xs text-charcoal-700/70">View →</p>
      </Card>
    </Link>
  );
}

function Step({ n, text, href }: { n: number; text: string; href: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-plum-600 text-xs font-bold text-white">{n}</span>
      <Link href={href} className="text-charcoal-800 underline-offset-2 hover:underline">
        {text}
      </Link>
    </li>
  );
}
