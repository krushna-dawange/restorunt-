# Security — repository and platform posture

## Never put in the repo or client code

- `SUPABASE_SERVICE_ROLE_KEY` or any other server-only secret
- Payment secrets, SMTP passwords, private keys
- Raw connection strings (`DATABASE_URL`)

`.env.example` contains **placeholders only**. Real values live in Vercel environment
variables and the Supabase vault/secrets. `.env*` files are gitignored; the only exception
is `.env.example`.

## Current posture (verified)

- **Repo visibility:** currently **public** — recommend making it private before adding
  proprietary source code (pending owner decision; do NOT change visibility without sign-off).
- **Branch protection:** not verifiable from this integration (403 from API). Verify `main`
  protection before merging to `main`.
- **Auth (Supabase):** passwords must be min **12** characters, breached-password screening
  enabled, CAPTCHA/bot protection enabled where a provider is provisioned, signup rate
  limits, email verification on, redirect allowlists set, security notifications enabled,
  MFA for privileged surfaces. As of this scaffold the project is NOT yet hardened to this
  bar — see docs/roadmap.md.
- **RLS:** enabled on every tenant-owned table once the migration is applied; no client-side
  tenant ids.
- **Audit logs:** append-only, tenant-scoped, written by privileged server operations.

## Credentials management

- `SUPABASE_SERVICE_ROLE_KEY` — server-only; never imported in client code.
- Frontend — publishable/anon key only; RLS enforces the boundary.
- Never print or commit keys. Rotate any key that may appear in git history.

## Reporting

See `SECURITY.md`. Do not file sensitive security issues in public (public) issues.
