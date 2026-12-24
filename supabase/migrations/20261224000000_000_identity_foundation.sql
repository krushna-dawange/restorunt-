# -----------------------------------------------------------------------------
# restorunt — tenant-aware identity foundation (schema design, NOT applied)
# -----------------------------------------------------------------------------
# STATUS: DRAFT. Not applied to the live Supabase project.
# Do not apply until:
#   1. the Supabase project identity and intended use are confirmed,
#   2. this migration is reviewed,
#   3. migrations are applied through the controlled migration path.
#
# Design principles:
#   - organizations == tenants. Every tenant-owned row carries organization_id.
#   - RLS is enabled on every tenant-owned table.
#   - Service-role connections bypass RLS; the frontend uses publishable key only.
#   - No float money; monetary values are integer minor units.
#   - Audit logs are append-only.
# -----------------------------------------------------------------------------

create extension if not exists "pgcrypto";

-- ===========================================================================
-- Organizations (tenants)
-- ===========================================================================
create table if not exists public.organizations (
  id               uuid        primary key default gen_random_uuid(),
  name             text        not null,
  slug             text        not null unique,
  legal_name       text,
  hospitality_type text,
  phone            text,
  email            text,
  address          text,
  city             text,
  postal_code      text,
  country          text,
  owner_id         uuid        references auth.users(id) on delete set null,
  settings         jsonb       not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_organizations_owner on public.organizations (owner_id);

-- ===========================================================================
-- Profiles — 1:1 with auth.users (the app-level user mapping)
-- ===========================================================================
create table if not exists public.profiles (
  id          uuid        primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ===========================================================================
-- Roles (per-organization) and Permissions (global catalog)
-- ===========================================================================
create table if not exists public.roles (
  id               uuid        primary key default gen_random_uuid(),
  organization_id  uuid        not null references public.organizations(id) on delete cascade,
  name             text        not null,
  description      text,
  is_default       boolean     not null default false,
  is_system        boolean     not null default false,
  created_at       timestamptz not null default now(),
  unique (organization_id, name)
);

create table if not exists public.permissions (
  id          uuid        primary key default gen_random_uuid(),
  key         text        not null unique,   -- e.g. "orders.read"
  category    text        not null,          -- e.g. "orders"
  description text
);

create table if not exists public.role_permissions (
  id           uuid        primary key default gen_random_uuid(),
  role_id      uuid        not null references public.roles(id) on delete cascade,
  permission_id uuid       not null references public.permissions(id) on delete cascade,
  unique (role_id, permission_id)
);

-- ===========================================================================
-- Outlets (an outlet belongs to exactly one organization)
-- ===========================================================================
create table if not exists public.outlets (
  id               uuid        primary key default gen_random_uuid(),
  organization_id  uuid        not null references public.organizations(id) on delete cascade,
  name             text        not null,
  slug             text        not null,
  code             text        not null,
  address          text,
  phone            text,
  email            text,
  timezone         text        not null default 'UTC',
  currency         text        not null default 'INR',
  operating_hours  jsonb       not null default '{}'::jsonb,
  latitude         numeric(9, 6),
  longitude        numeric(9, 6),
  is_active        boolean     not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organization_id, code),
  unique (organization_id, slug)
);

create index if not exists idx_outlets_org on public.outlets (organization_id);

-- ===========================================================================
-- Organization memberships (user -> organization, via role)
-- ===========================================================================
create table if not exists public.organization_memberships (
  id               uuid        primary key default gen_random_uuid(),
  organization_id  uuid        not null references public.organizations(id) on delete cascade,
  user_id          uuid        not null references auth.users(id) on delete cascade,
  role_id          uuid        references public.roles(id) on delete set null,
  status           text        not null default 'active' check (status in ('active', 'suspended')),
  invited_at       timestamptz not null default now(),
  accepted_at      timestamptz,
  suspended_at     timestamptz,
  suspended_reason text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index if not exists idx_org_memberships_user on public.organization_memberships (user_id);
create index if not exists idx_org_memberships_org  on public.organization_memberships (organization_id);

-- ===========================================================================
-- Outlet memberships (user -> outlet, scoped role; can override org role)
-- ===========================================================================
create table if not exists public.outlet_memberships (
  id               uuid        primary key default gen_random_uuid(),
  organization_id  uuid        not null references public.organizations(id) on delete cascade,
  outlet_id        uuid        not null references public.outlets(id) on delete cascade,
  user_id          uuid        not null references auth.users(id) on delete cascade,
  role_id          uuid        references public.roles(id) on delete set null,
  created_at       timestamptz not null default now(),
  unique (outlet_id, user_id)
);

create index if not exists idx_outlet_memberships_outlet on public.outlet_memberships (outlet_id);
create index if not exists idx_outlet_memberships_user   on public.outlet_memberships (user_id);

-- ===========================================================================
-- Organization settings (1:1 with organizations)
-- ===========================================================================
create table if not exists public.organization_settings (
  organization_id uuid        primary key references public.organizations(id) on delete cascade,
  timezone        text        not null default 'UTC',
  currency        text        not null default 'INR',
  locale          text        not null default 'en-IN',
  logo_url        text,
  settings        jsonb       not null default '{}'::jsonb,
  updated_at      timestamptz not null default now()
);

-- ===========================================================================
-- Audit logs (append-only, tenant-scoped)
-- ===========================================================================
create table if not exists public.audit_logs (
  id               uuid        primary key default gen_random_uuid(),
  organization_id  uuid        references public.organizations(id) on delete set null,
  actor_user_id    uuid        references auth.users(id) on delete set null,
  action           text        not null,   -- e.g. "organization.created"
  resource_type    text        not null,   -- e.g. "organizations"
  resource_id      uuid,
  metadata         jsonb       not null default '{}'::jsonb,
  ip_address       inet,
  created_at       timestamptz not null default now()
);

create index if not exists idx_audit_logs_org   on public.audit_logs (organization_id, created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_user_id, created_at desc);

-- ===========================================================================
-- updated_at trigger
-- ===========================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_organizations_updated on public.organizations;
create trigger trg_organizations_updated before update on public.organizations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_outlets_updated on public.outlets;
create trigger trg_outlets_updated before update on public.outlets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_org_memberships_updated on public.organization_memberships;
create trigger trg_org_memberships_updated before update on public.organization_memberships
  for each row execute function public.set_updated_at();

drop trigger if exists trg_org_settings_updated on public.organization_settings;
create trigger trg_org_settings_updated before update on public.organization_settings
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- RLS
-- ===========================================================================
alter table public.organizations            enable row level security;
alter table public.profiles                 enable row level security;
alter table public.roles                    enable row level security;
alter table public.permissions              enable row level security;
alter table public.role_permissions         enable row level security;
alter table public.outlets                  enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.outlet_memberships       enable row level security;
alter table public.organization_settings    enable row level security;
alter table public.audit_logs               enable row level security;

-- Helper: organization ids the current user belongs to (security definer so
-- policies don't recurse into their own table). Requires an accepted, active
-- membership.
create or replace function public.current_user_organization_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id
  from public.organization_memberships
  where user_id = auth.uid()
    and accepted_at is not null
    and status = 'active';
$$;

-- Organizations: users can read/update only organizations they belong to.
create policy orgs_select on public.organizations
  for select using (id in (select public.current_user_organization_ids()));
create policy orgs_update on public.organizations
  for update using (id in (select public.current_user_organization_ids()))
  with check (id in (select public.current_user_organization_ids()));
-- NOTE: no INSERT/DELETE policy on organizations. Tenant creation is a
-- privileged server-side flow (see the last section of this file).

-- Profiles: users see only their own profile.
create policy profiles_select_own on public.profiles
  for select using (id = auth.uid());
create policy profiles_insert_own on public.profiles
  for insert with check (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- Roles: members of an organization see its roles; writes restricted to
-- orgs whose roles they manage (enforced at the server later).
create policy roles_select on public.roles
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy roles_insert on public.roles
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy roles_update on public.roles
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));

-- Permissions: global catalog, readable by authenticated users.
create policy permissions_select on public.permissions
  for select using (auth.uid() is not null);

-- Role permissions: readable by org members; writes similar to roles.
create policy role_permissions_select on public.role_permissions
  for select using (
    role_id in (select id from public.roles where organization_id in (select public.current_user_organization_ids()))
  );
create policy role_permissions_insert on public.role_permissions
  for insert with check (
    role_id in (select id from public.roles where organization_id in (select public.current_user_organization_ids()))
  );
create policy role_permissions_update on public.role_permissions
  for update using (
    role_id in (select id from public.roles where organization_id in (select public.current_user_organization_ids()))
  );

-- Outlets: org members.
create policy outlets_select on public.outlets
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy outlets_insert on public.outlets
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy outlets_update on public.outlets
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));
create policy outlets_delete on public.outlets
  for delete using (false);   -- no hard deletes; deactivate instead

-- Memberships: users see their own membership rows and can see memberships of orgs they belong to.
create policy org_memberships_select on public.organization_memberships
  for select using (
    organization_id in (select public.current_user_organization_ids())
    or user_id = auth.uid()
  );
create policy org_memberships_insert on public.organization_memberships
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy org_memberships_update on public.organization_memberships
  for update using (
    organization_id in (select public.current_user_organization_ids())
    or user_id = auth.uid()
  );

-- Outlet memberships: org members.
create policy outlet_memberships_select on public.outlet_memberships
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy outlet_memberships_insert on public.outlet_memberships
  for insert with check (organization_id in (select public.current_user_organization_ids()));

-- Org settings: org members.
create policy org_settings_select on public.organization_settings
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy org_settings_update on public.organization_settings
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));

-- Audit logs: members of the org can read; inserts allowed for members.
-- No UPDATE/DELETE policies — append-only.
create policy audit_logs_select on public.audit_logs
  for select using (
    organization_id in (select public.current_user_organization_ids()) or organization_id is null
  );
create policy audit_logs_insert on public.audit_logs
  for insert with check (organization_id in (select public.current_user_organization_ids()));

-- ===========================================================================
-- Organization creation path
-- ===========================================================================
-- No client-side INSERT policy on organizations: tenant creation is a
-- privileged server-side flow. It must:
--   1. verify the user is authenticated,
--   2. verify no conflicting organization exists for this user,
--   3. insert the organization via the service-role client (server only),
--   4. create the organization_settings row,
--   5. create the owner membership (role = owner, accepted_at = now()),
--   6. write an audit log entry.
-- Tenant ids and roles are never taken from browser-supplied input.
