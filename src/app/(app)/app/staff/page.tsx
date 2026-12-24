import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { CoralButton } from "@/components/ui/Button";
import { safeFetch } from "@/lib/server/safe-fetch";
import { listOrgMembers } from "@/lib/services/staff";
import { listRoles } from "@/lib/services/roles";
import { StaffManager } from "./_components/StaffManager";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const { data, error } = await safeFetch(async ({ org, service }) => {
    const [members, roles] = await Promise.all([
      listOrgMembers(service, org.id),
      listRoles(service, org.id),
    ]);
    return { members, roles };
  });

  return (
    <>
      <PageHeader title="Staff" description="Members of your organization and their roles." />
      <div className="mb-4 flex justify-end">
        <Link href="/app/staff/invitations">
          <CoralButton size="sm">Invite staff</CoralButton>
        </Link>
      </div>
      {error || !data ? (
        <Card className="p-6">
          <EmptyState
            title="Couldn't load staff"
            body={error ? "The app could not read the database. Migrations may be pending — see docs/database.md." : "Set up your organization first."}
            action={
              <Link href="/app/organization">
                <CoralButton size="sm">Go to organization</CoralButton>
              </Link>
            }
          />
        </Card>
      ) : (
        <Card className="p-5">
          <StaffManager members={data.members} roles={data.roles} />
        </Card>
      )}
    </>
  );
}
