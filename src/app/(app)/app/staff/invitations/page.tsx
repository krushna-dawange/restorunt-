import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { safeFetch } from "@/lib/server/safe-fetch";
import { listInvitations } from "@/lib/services/staff";
import { listOutlets } from "@/lib/services/outlets";
import { listRoles } from "@/lib/services/roles";
import { InvitationsPanel } from "./_components/InvitationsPanel";

export const dynamic = "force-dynamic";

export default async function InvitationsPage() {
  const { data, error } = await safeFetch(async ({ org, service }) => {
    const [invitations, outlets, roles] = await Promise.all([
      listInvitations(service, org.id),
      listOutlets(service, org.id),
      listRoles(service, org.id),
    ]);
    return { invitations, outlets, roles };
  });

  return (
    <>
      <PageHeader
        title="Invitations"
        description="Invite staff to your organization. The invitee receives a link they can use to accept."
      />
      {error || !data ? (
        <Card className="p-6">
          <EmptyState
            title="Couldn't load invitations"
            body={error ? "The app could not read the database. Migrations may be pending — see docs/database.md." : "Set up your organization first."}
          />
        </Card>
      ) : (
        <Card className="p-5">
          <InvitationsPanel
            invitations={data.invitations}
            outlets={data.outlets.map((o) => ({ id: o.id, name: o.name }))}
            roles={data.roles.map((r) => ({ id: r.id, name: r.name }))}
          />
        </Card>
      )}
    </>
  );
}
