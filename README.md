# restorunt-

**Hospitality OS** — a multi-tenant commercial SaaS for restaurants and hotels
(POS, kitchen display, QR ordering, inventory, hotel front-desk, finance).

> Status: **Identity & Business Foundation stage**. The app is a real, working,
> database-backed module: business registration, staff login, email verification,
> forgot/reset password, organization/outlet/staff/floor/table management, QR
> codes, invitations, and role/permission management — with a verifiable tenant
> boundary in the application layer. Everything still unapplied to the real
> Supabase project is explicit (see docs/database.md).

## Stack

- **Frontend:** Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS
- **Backend:** Next.js server actions + services (no second backend service yet)
- **Database:** Supabase PostgreSQL with RLS (tenant-scoped)
- **Auth:** Supabase Auth (email + password verification; MFA enabled for
  privileged surfaces later)
- **Deploy:** Vercel (linked; not yet deployed)
- **Test:** Vitest — unit + service-layer tenant-isolation tests

## Repository layout

```
src/
  app/
    (app)/app/          protected app pages (dashboard, org, outlets, staff,
                       invitations, roles, floors, tables, QR)
    (auth)/             login, register, forgot/reset password, verify-email
    (join)/join/[token] staff invitation acceptance
    auth/callback/      email verification + OAuth-code exchange
    q/[outletSlug]/[token]  customer-facing QR route (no auth)
    api/healthz/        GET /api/healthz
  components/
    app/                Shell, NavRail, AuthLayout, PageHeader, LogoutButton
    ui/                 Button, Card, Badge, FormField, Alert
  lib/
    auth/               current-user + org-context resolution
    server/actions/     server actions (validation → permission → service)
    services/           server-side data layer (orgs, outlets, floors, tables,
                        qr, staff, roles, audit)
    qr/                 secure token generation + render
    supabase/           browser/server/privileged clients
    validation/         zod schemas (single source of truth)
supabase/
  migrations/           unapplied (see docs/database.md)
tests/
  unit/                 validation · billing · service-layer tenant isolation
  integration/          live-database tenant isolation (skipped until applied)
docs/
  architecture.md · database.md · security.md · roadmap.md
```

## Quickstart

Requirements: Node 22 LTS (see `.nvmrc`).

```bash
npm ci
npm run dev            # dev server on http://localhost:3000
```

Copy `.env.example` to `.env.local` and fill in real values. Never commit
`.env.local` or real credentials.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `start` | Next.js dev/prod server |
| `npm run build` | Production build |
| `npm run lint` | ESLint (next/core-web-vitals + prettier-safe) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit + service-layer tests (Vitest) |
| `npm run test:integration` | Live-database tests (requires `INTEGRATION_DB_URL`) |
| `npm run db:migrate` / `db:seed` | Migration tooling (see docs/database.md) |

## Environment variables

See `.env.example`. Public values use `NEXT_PUBLIC_` and are safe for the
browser; `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` are server-only and
must never be shipped to the browser.

## Database

Migrations are **not applied**. The tenant-aware schema (organizations, profiles,
memberships, roles, permissions, outlets, floors, dining_areas, tables,
qr_tokens, invitations, audit_logs) is designed in
`supabase/migrations/` and described in `docs/database.md`. Do not apply
migrations until the Supabase project identity is confirmed.

## Security

See `SECURITY.md` and `docs/security.md`. Role/permission checks run on the
server; the frontend never supplies a trusted tenant id. Repository visibility,
license, and branch protection are pending owner decisions.
