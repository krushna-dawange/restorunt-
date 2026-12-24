import type { ReactNode } from "react";
import { NavRail } from "@/components/app/NavRail";
import { LogoutButton } from "@/components/app/LogoutButton";

export function Shell({
  user,
  orgName,
  children,
}: {
  user: { email: string | null; fullName: string | null };
  orgName: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-ivory-50">
      <NavRail orgName={orgName} email={user.email} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-ivory-200 bg-white px-6 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs text-charcoal-700">
              {orgName ? `Organization: ${orgName}` : "No organization selected"}
            </div>
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
