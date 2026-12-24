# Roadmap — Identity & Business Foundation

## Current state (verified)

The app is a real, working, database-backed module at the foundation stage.
Implemented and verified by build/lint/typecheck/tests/preview:
- Registration, email verification, login, logout, forgot/reset password, resend verification
- Organization create/edit (name, hospitality type, contact, address, country/currency/timezone)
- Outlets (create/edit/view, activate/deactivate, address/contact/hours/timezone/currency)
- Staff (invitations, acceptance, profiles, membership, outlet assignment, roles, permissions, suspension)
- Roles & permissions (create role, toggle permissions per role)
- Floors & dining areas (create/deactivate)
- Tables (create/edit/deactivate, all documented status values)
- QR generation (unique secure public token, `/q/{outletSlug}/{publicTableToken}`,
  download/print/activation/revocation/regeneration/validation, invalid-QR screen)
- Tenant isolation enforced at the service layer (verified by fake-DB tests)
- 58 unit tests (validation, QR tokens, tenant isolation, billing)

Not yet verified: no live Supabase persistence, no live auth flow, no real customer
QR scan — migrations are NOT applied and no real credentials are in this environment.

## Remaining work (blockers, pending owner)

- [ ] Apply migrations to an owner-confirmed Supabase project (owner action; identity must be confirmed first)
- [ ] Apply auth hardening to the confirmed Supabase project (password min 12, HIBP, CAPTCHA, SMTP, redirect allowlist)
- [ ] Make the repository private (owner action — do not change visibility unilaterally)
- [ ] Branch protection on `main` (owner/admin action)
- [ ] License selection (owner decision)
- [ ] Live tenant-isolation suite against the applied database (see tests/integration)
- [ ] Vercel deployment + health check in each target (owner action; do not deploy unilaterally)

## Priority 2 — first vertical slice (after foundation is live)

Business owner registers → verifies email → creates organization → creates first outlet →
manager invited → employee accepts → manager creates floor → adds table → QR token created →
customer scans QR → correct outlet/table resolved → customer browses menu → customer places
order → order persisted → cashier/KOT/kitchen/waiter/billing/payment/inventory/reports.

## Priority 3+ — expansion

Hotel front-desk, full menu/inventory, AI assistant, loyalty, reports, offline mode,
platform super-admin, subscriptions/payments, deployment hardening.

## Explicit non-goals right now

- No fake dashboards, no placeholder auth, no simulated payments, no dummy data masquerading as real.
- No deployment of this scaffold. Do not claim otherwise.
