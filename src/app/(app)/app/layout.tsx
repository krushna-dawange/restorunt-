import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser, getCurrentOrgContext } from "@/lib/auth/context";
import { Shell } from "@/components/app/Shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const context = await getCurrentOrgContext().catch(() => null);

  return (
    <Shell user={user} orgName={context?.org.name ?? null}>
      {children}
    </Shell>
  );
}
