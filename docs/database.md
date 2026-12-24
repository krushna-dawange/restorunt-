# Data model — tenant-aware foundation

**Status: designed (two migrations, unapplied). Not a live schema.**

The single source of truth for the intended database design is
`supabase/migrations/`. This document explains both migrations and the parts
that are not yet in the database.

## Migration 000 — identity foundation

`supabase/migrations/20261224000000_000_identity_foundation.sql`

| Table | Purpose | Tenant scope |
| --- | --- | --- |
| `organizations` | Tenants (the SaaS boundary) | — |
| `profiles` | 1:1 mapping of `auth.users` → app user profile | per-user |
| `roles` | Per-organization roles (incl. system roles) | organization_id |
| `permissions` | Global permission catalog | — |
| `role_permissions` | Role → permission grants | via role |
| `outlets` | Physical/virtual locations within an org | organization_id |
| `organization_memberships` | user → organization membership (status, accepted_at, suspended_at) | organization_id |
| `outlet_memberships` | user → outlet assignment | outlet_id / organization_id |
| `organization_settings` | Per-organization config | organization_id |
| `audit_logs` | Append-only action trail | organization_id (nullable) |

Constraints: tenant-scoped UNIQUE (organization_id, slug)/(organization_id, code)
on `outlets`, UNIQUE (organization_id, user_id) on `organization_memberships`,
UNIQUE (outlet_id, user_id) on `outlet_memberships`, UNIQUE (organization_id,
slug) on `organizations`, UNIQUE (role_id, permission_id) on
`role_permissions`. RLS is enabled on every tenant-owned table (`public`
policies scoped to `current_user_organization_ids()`), `audit_logs` is
append-only, and `organization_id` never comes from the client.

## Migration 001 — business foundation

`supabase/migrations/20261224000100_000_business_foundation.sql`

| Table | Purpose | Tenant scope |
| --- | --- | --- |
| `floors` | Floors within an outlet | organization_id / outlet_id |
| `dining_areas` | Areas within a floor | organization_id / floor_id |
| `tables` | Dining tables with status, shape, seating | organization_id / outlet_id |
| `qr_tokens` | Cryptographically random customer QR tokens | organization_id / outlet_id / table_id |
| `invitations` | Staff invitations (hashed token, never the raw token) | organization_id |

Constraints: UNIQUE (outlet_id, code) on `floors`, UNIQUE (floor_id, name) on
`dining_areas`, UNIQUE (outlet_id, table_number) on `tables`, partial UNIQUE index
of one active `qr_tokens` per `table_id`, UNIQUE on `qr_tokens.token` and on
`invitations.token_hash`, status check constraints, all five tables have RLS and
soft-delete columns.

## Tenant resolution

The browser never supplies a trusted tenant id. Server components and actions
resolve the current user's org context from the server-side session (cookie),
verify the user's accepted membership server-side, and pass the tenant scope
to every query. Cross-tenant access is rejected at the application and the RLS
layer.

## Audit trail

`audit_logs` is append-only, tenant-scoped, and written by privileged server
operations (organization/outlet/floor/table/QR/staff/role mutations).

## Not yet designed

menus, menu_categories, menu_items, orders, order_items, order_events,
kot_tickets, customers, invoices, payments, inventory
(ingredients/recipes/receipts/movements), hotel (rooms/reservations/folios),
subscriptions. Each must carry the same tenant-scope discipline and RLS.

## How to apply (owner, after confirmation)

1. Confirm the connected Supabase project is dedicated to this hospitality application.
2. Review both migrations.
3. Apply via the controlled path (`supabase db push`) or the Supabase migration
   workflow — never paste production SQL by hand.
4. Verify RLS by attempting cross-tenant queries with fixture data (test, then revert).
5. Until this is done, do not claim tenant isolation or persistence as live.
