# Architecture

## Stage

Identity & Business Foundation. The architecture below describes a working app.
No POS, orders, or payments are implemented yet — see docs/database.md.

## Principles

1. **Tenant isolation is server-side.** The browser never supplies a trusted tenant id. Every
   protected request is authenticated, resolved to an organization, authorized against
   role permissions, and audited.
2. **Server-side truth for money and state.** Tax, discounts, payments, invoices and stock
   movements are computed and validated on the server, in transactions.
3. **No float money.** All monetary values are integer minor units (e.g. paise/cents).
4. **No second service by default.** A Next.js application (App Router) fronts server-side
   route handlers/actions and Supabase; a separate backend service is introduced only when a
   documented architectural requirement justifies it.
5. **No fake data as production data.** Every data path writes through the real persistence layer.

## Layers

```
Browser (React) — publishable key only
      │
      ▼
Next.js App Router (src/app) — server actions + server components
      │  auth → org context → permission gate → service
      ▼
Services (src/lib/services) — validation, tenancy, audit
      │
      ▼
Supabase Postgres (RLS-enforced) + auth.users + storage
      │
      ▼
Vercel (hosting) · Supabase Auth (identity) · SMTP email (TODO)
```

- **Frontend:** Next.js 15 (App Router) · React 19 · Tailwind CSS · TypeScript strict.
- **Backend:** Next.js server actions (`src/lib/server/actions/*`) calling services
  (`src/lib/services/*`), which talk to Supabase.
- **Database:** Supabase PostgreSQL, RLS on tenant-owned tables, migrations under
  `supabase/migrations/`.
- **Auth:** Supabase Auth — email/password with verification; hosted flows for
  forgot/reset and email verification.

## Request flow (protected)

1. Request enters a server component or server action.
2. Authenticate (Supabase session cookie).
3. Resolve org context: active membership in the org slug cookie (never trusted from client).
4. Check the permission required for the operation (from role + permissions).
5. Execute with trusted tenant context (service-role client, org-scoped).
6. Write an audit record (best-effort, append-only).

## QR ordering flow (customer, no auth)

1. Scan QR on table → `/q/{outletSlug}/{publicTableToken}` (no auth).
2. Server looks up the token, verifies the outlet slug matches the token's outlet, and
   renders the outlet/table identity. Invalid/revoked/inactive → explicit invalid screen.
3. Never expose internal ids in the URL or the payload.

## Deployment

- Staging and production are separate Vercel targets.
- The health check (`/api/healthz`) must be verified in each environment.
- Secrets live in Vercel environment variables / Supabase vault, never in git.
