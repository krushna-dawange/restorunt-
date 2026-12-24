import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { Card } from "@/components/ui/Card";
import { getCurrentUser, getCurrentOrgContext } from "@/lib/auth/context";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import { listOutlets } from "@/lib/services/outlets";
import { NewTableForm } from "./_components/NewTableForm";

export const dynamic = "force-dynamic";

export default async function NewTablePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const context = await getCurrentOrgContext().catch(() => null);
  if (!context) redirect("/app/organization");

  const service = await createPrivilegedServerSupabaseClient();
  const outlets = await listOutlets(service, context.org.id).then((o) => o.filter((x) => x.is_active));

  return (
    <>
      <PageHeader title="Add a table" description="Create a table in one of your outlets." />
      {outlets.length === 0 ? (
        <Card className="p-6">
          <p className="text-charcoal-700">
            You need an outlet first. <Link href="/app/outlets" className="text-plum-600 underline">Add one</Link>.
          </p>
        </Card>
      ) : (
        <Card className="p-5">
          <NewTableForm outlets={outlets} />
        </Card>
      )}
    </>
  );
}
