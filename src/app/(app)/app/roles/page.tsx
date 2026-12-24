import { PageHeader } from "@/components/app/PageHeader";
import { Card, EmptyState } from "@/components/ui/Card";
import { safeFetch } from "@/lib/server/safe-fetch";
import { listRoles, listPermissions } from "@/lib/services/roles";
import { RolesManager } from "./_components/RolesManager";

export const dynamic = "force-dynamic";

export default async function RolesPage() {
  const { data, error } = await safeFetch(async ({ org, service }) => {
    const [roles, permissions] = await Promise.all([
      listRoles(service, org.id),
      listPermissions(service),
    ]);
    return { orgId: org.id, roles, permissions };
  });

  return (
    <>
      <PageHeader
        title="Roles & permissions"
        description="Permissions are granted per role. A cashier must not perform owner-level administrative operations — the server enforces this, not the UI."
      />
      {error || !data ? (
        <Card className="p-6">
          <EmptyState title="Couldn't load roles" body={error ? "The app could not read the database. Migrations may be pending — see docs/database.md." : "Set up your organization first."} />
        </Card>
      ) : (
        <RolesManager roles={data.roles} permissions={data.permissions} />
      )}
    </>
  );
}
