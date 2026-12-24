import { isValidTokenFormat } from "@/lib/qr/token";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import { lookupQr, type QrLookupResult } from "@/lib/services/qr";

export const dynamic = "force-dynamic";

export default async function CustomerQrPage({
  params,
}: {
  params: Promise<{ outletSlug: string; token: string }>;
}) {
  const { outletSlug, token } = await params;

  let state:
    | { ok: true; outlet: string; tableNumber: string; displayName: string | null }
    | { ok: false; reason: "not_found" | "revoked" | "outlet_inactive" | "unavailable" };

  if (!isValidTokenFormat(token) || !outletSlug) {
    state = { ok: false, reason: "not_found" };
  } else {
    try {
      const service = await createPrivilegedServerSupabaseClient();
      const lookup = await lookupQr(service, outletSlug, token);
      if (lookup.ok) {
        state = {
          ok: true,
          outlet: lookup.outlet.name,
          tableNumber: lookup.table.number,
          displayName: lookup.table.displayName,
        };
      } else {
        state = { ok: false, reason: lookup.reason };
      }
    } catch {
      // Never render a 500 for a customer-facing failure. This can happen
      // because the service is misconfigured or unavailable.
      state = { ok: false, reason: "unavailable" };
    }
  }

  return <>{state.ok ? <ValidPage outlet={state.outlet} tableNumber={state.tableNumber} displayName={state.displayName} /> : <InvalidPage reason={state.reason} />}</>;
}

function ValidPage({ outlet, tableNumber, displayName }: { outlet: string; tableNumber: string; displayName: string | null }) {
  return (
    <main className="flex min-h-screen flex-col bg-ivory-50">
      <header className="flex items-center justify-between border-b border-ivory-200 bg-white px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-plum-600">restorunt</p>
          <p className="font-display text-xl font-bold text-charcoal-900">{outlet}</p>
        </div>
        <span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-700">
          Table {tableNumber}
        </span>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-charcoal-700">
          {displayName ?? `Table ${tableNumber}`}
        </p>
        <h1 className="mt-3 max-w-xl font-display text-3xl font-bold text-charcoal-900">
          You&apos;re at {outlet}
        </h1>
        <p className="mt-4 max-w-md text-charcoal-700">
          Ordering and payment flows arrive in the next milestone. This QR link is verified and ready for this table — scanning it identifies you and your table.
        </p>
        <div className="mt-8 rounded-2xl border border-ivory-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-charcoal-700">Table</p>
          <p className="mt-1 font-display text-4xl font-bold text-charcoal-900">{tableNumber}</p>
        </div>
      </main>
    </main>
  );
}

function InvalidPage({ reason }: { reason: "not_found" | "revoked" | "outlet_inactive" | "unavailable" }) {
  const copy: Record<string, { title: string; body: string }> = {
    not_found: {
      title: "This QR code isn't valid",
      body: "The code is unknown or no longer active. Please ask a staff member for a fresh QR code.",
    },
    revoked: {
      title: "This QR code has been revoked",
      body: "The code was rotated or retired for this table. Please ask a staff member for a fresh QR code.",
    },
    outlet_inactive: {
      title: "This outlet is not active",
      body: "The outlet behind this QR code is currently inactive. Please ask a staff member.",
    },
    unavailable: {
      title: "This QR code is temporarily unavailable",
      body: "The service could not verify this code right now. Please ask a staff member to help.",
    },
  };

  const c = copy[reason] ?? copy.not_found;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory-50 px-6 text-center">
      <div className="max-w-sm rounded-2xl border border-ivory-200 bg-white p-8 shadow-sm">
        <p className="font-display text-2xl font-bold text-charcoal-900">{c.title}</p>
        <p className="mt-3 text-sm leading-relaxed text-charcoal-700">{c.body}</p>
      </div>
    </main>
  );
}
