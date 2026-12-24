"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/app/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/app/organization", label: "Organization", icon: "◉" },
  { href: "/app/outlets", label: "Outlets", icon: "⌂" },
  { href: "/app/staff", label: "Staff", icon: "👥" },
  { href: "/app/roles", label: "Roles & permissions", icon: "🛡" },
  { href: "/app/floors", label: "Floors", icon: "⌗" },
  { href: "/app/tables", label: "Tables", icon: "◎" },
  { href: "/app/qr", label: "QR codes", icon: "⊞" },
];

export function NavRail({ orgName, email }: { orgName: string | null; email: string | null }) {
  const pathname = usePathname();
  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-charcoal-900 text-ivory-100 md:flex">
      <div className="flex items-center gap-3 border-b border-charcoal-700 px-5 py-4">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-plum-600 text-lg font-bold text-white">R</div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight">restorunt</p>
          <p className="truncate text-xs text-ivory-200/70">{orgName ?? "Hospitality OS"}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-plum-600 text-white" : "text-ivory-100/85 hover:bg-charcoal-700 hover:text-white"
              }`}
            >
              <span aria-hidden className="w-5 text-center text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-charcoal-700 px-4 py-4">
        <p className="truncate text-xs text-ivory-200/70">Signed in as {email ?? "—"}</p>
      </div>
    </aside>
  );
}
