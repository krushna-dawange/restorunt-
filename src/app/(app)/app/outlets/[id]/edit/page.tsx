import { notFound, redirect } from "next/navigation";
import { getCurrentUser, getCurrentOrgContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/app/PageHeader";
import { Card } from "@/components/ui/Card";
import { getOutlet } from "@/lib/services/outlets";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import { OutletEditForm } from "./_components/OutletEditForm";

export const dynamic = "force-dynamic";

export default async function EditOutletPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const context = await getCurrentOrgContext().catch(() => null);
  if (!context) redirect("/app/organization");

  const service = await createPrivilegedServerSupabaseClient();
  const outlet = await getOutlet(service, context.org.id, id).catch(() => null);
  if (!outlet) notFound();

  return (
    <>
      <PageHeader title={`Edit ${outlet.name}`} description="Update the outlet profile, timezone and currency." />
      <Card className="p-5">
        <OutletEditForm outlet={outlet} />
      </Card>
    </>
  );
}
