import { getCurrentUser, getCurrentOrgContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/app/PageHeader";
import { getOrganization } from "@/lib/services/orgs";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { OrganizationForm } from "./_components/OrganizationForm";

export const dynamic = "force-dynamic";

export default async function OrganizationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const context = await getCurrentOrgContext().catch(() => null);

  if (!context) {
    return (
      <>
        <PageHeader
          title="Create your organization"
          description="Register your business. You'll be the owner and can invite your team next."
        />
        <OrganizationForm mode="create" />
      </>
    );
  }

  const service = await createPrivilegedServerSupabaseClient();
  const org = await getOrganization(service, context.org.id);

  if (!org) {
    return <p className="text-charcoal-700">Organization not found.</p>;
  }

  return (
    <>
      <PageHeader
        title={org.name}
        description={`${org.hospitality_type ?? "Hospitality business"} · ${org.slug}`}
      />
      <OrganizationForm mode="edit" org={org} defaultName={org.name} />
    </>
  );
}
