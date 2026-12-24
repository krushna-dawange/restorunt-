# Security policy

This is a commercial, multi-tenant hospitality SaaS. Security is a release gate, not an afterthought.

## Reporting a vulnerability

- Do not open a public GitHub issue for security vulnerabilities.
- Email the maintainer of the repository (see GitHub profile) directly.
- Include: affected component, reproduction steps, impact, and any suggested mitigations.

## Credential handling

- Never commit `.env*` files (only `.env.example`, placeholders only).
- Never pass service-role or secret keys to browser-side code.
- Frontend uses the **publishable** key only; Row Level Security enforces tenant isolation.
- If a key is committed, rotate it immediately and purge it from history.

## Supabase notes

- `SUPABASE_SERVICE_ROLE_KEY` — server-only. Never import in client components.
- RLS must be enabled on every tenant-owned table (see docs/database.md).
- Auth hardening is in progress: password policy, breached-password screening, captcha,
  redirect allowlists, email notifications (see docs/security.md).

## Scope

Applies to the repository, the Supabase project, and the Vercel deployment.
