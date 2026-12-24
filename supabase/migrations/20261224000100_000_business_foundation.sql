# -----------------------------------------------------------------------------
# restorunt — business foundation (floors, dining areas, tables, QR, invitations)
# -----------------------------------------------------------------------------
# STATUS: DRAFT. Not applied. Reviewed by a human before applying.
#
# All tenant-owned tables carry organization_id and have RLS enabled.
# No hard deletes — tables/floors/areas are deactivated, not deleted.
# -----------------------------------------------------------------------------

-- ===========================================================================
-- Floors
-- ===========================================================================
create table if not exists public.floors (
  id              uuid        primary key default gen_random_uuid(),
  organization_id uuid        not null references public.organizations(id) on delete cascade,
  outlet_id       uuid        not null references public.outlets(id) on delete cascade,
  name            text        not null,
  code            text        not null,
  sort_order      int         not null default 0,
  is_active       boolean     not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (outlet_id, code)
);

create index if not exists idx_floors_outlet on public.floors (outlet_id);

-- ===========================================================================
-- Dining areas (belong to a floor)
-- ===========================================================================
create table if not exists public.dining_areas (
  id              uuid        primary key default gen_random_uuid(),
  organization_id uuid        not null references public.organizations(id) on delete cascade,
  floor_id        uuid        not null references public.floors(id) on delete cascade,
  name            text        not null,
  display_order   int         not null default 0,
  is_active       boolean     not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (floor_id, name)
);

create index if not exists idx_dining_areas_floor on public.dining_areas (floor_id);

-- ===========================================================================
-- Tables (restaurant tables, not database tables)
-- ===========================================================================
create table if not exists public.tables (
  id              uuid        primary key default gen_random_uuid(),
  organization_id uuid        not null references public.organizations(id) on delete cascade,
  outlet_id       uuid        not null references public.outlets(id) on delete cascade,
  floor_id        uuid        references public.floors(id) on delete set null,
  dining_area_id  uuid        references public.dining_areas(id) on delete set null,
  table_number    text        not null,
  display_name    text,
  seating_capacity int        not null default 4 check (seating_capacity between 1 and 50),
  shape           text        not null default 'round'
                 check (shape in ('round', 'square', 'rectangle', 'oval', 'booth', 'bar')),
  status          text        not null default 'available'
                 check (status in ('available', 'occupied', 'reserved', 'running', 'billing', 'cleaning', 'unavailable')),
  is_active       boolean     not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (outlet_id, table_number)
);

create index if not exists idx_tables_outlet on public.tables (outlet_id);
create index if not exists idx_tables_floor  on public.tables (floor_id);
create index if not exists idx_tables_area   on public.tables (dining_area_id);

-- ===========================================================================
-- QR tokens — secure, public-but-unguessable tokens per table
-- ===========================================================================
create table if not exists public.qr_tokens (
  id             uuid        primary key default gen_random_uuid(),
  organization_id uuid       not null references public.organizations(id) on delete cascade,
  outlet_id      uuid       not null references public.outlets(id) on delete cascade,
  table_id       uuid       not null references public.tables(id) on delete cascade,
  -- a URL-safe, cryptographically random token (base64url, ~32 bytes).
  -- This is the ONLY credential used to resolve a customer QR link.
  token          text        not null unique,
  status         text        not null default 'active'
                 check (status in ('active', 'revoked')),
  activated_at   timestamptz not null default now(),
  revoked_at     timestamptz,
  regenerated_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- A table has at most one ACTIVE QR token.
create unique index if not exists idx_qr_tokens_active_table
  on public.qr_tokens (table_id) where status = 'active';
create index if not exists idx_qr_tokens_outlet on public.qr_tokens (outlet_id);

-- ===========================================================================
-- Staff invitations — pending staff invites
-- ===========================================================================
-- Only the HASH of the invite token is stored; the raw token is presented to
-- the invited employee (or the inviter for a copy) and never persisted in
-- clear text.
create table if not exists public.invitations (
  id              uuid        primary key default gen_random_uuid(),
  organization_id uuid        not null references public.organizations(id) on delete cascade,
  outlet_id       uuid        references public.outlets(id) on delete cascade,
  email           text        not null,
  role_id         uuid        references public.roles(id) on delete set null,
  invited_by      uuid        references auth.users(id) on delete set null,
  token_hash      text        not null unique,
  status          text        not null default 'pending'
                 check (status in ('pending', 'accepted', 'revoked', 'expired')),
  expires_at      timestamptz not null,
  accepted_at     timestamptz,
  revoked_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index if not exists idx_invitations_pending_email
  on public.invitations (organization_id, lower(email))
  where status = 'pending';
create index if not exists idx_invitations_outlet on public.invitations (outlet_id);

-- ===========================================================================
-- updated_at triggers
-- ===========================================================================
drop trigger if exists trg_floors_updated on public.floors;
create trigger trg_floors_updated before update on public.floors
  for each row execute function public.set_updated_at();

drop trigger if exists trg_dining_areas_updated on public.dining_areas;
create trigger trg_dining_areas_updated before update on public.dining_areas
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tables_updated on public.tables;
create trigger trg_tables_updated before update on public.tables
  for each row execute function public.set_updated_at();

drop trigger if exists trg_qr_tokens_updated on public.qr_tokens;
create trigger trg_qr_tokens_updated before update on public.qr_tokens
  for each row execute function public.set_updated_at();

drop trigger if exists trg_invitations_updated on public.invitations;
create trigger trg_invitations_updated before update on public.invitations
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- RLS
-- ===========================================================================
alter table public.floors         enable row level security;
alter table public.dining_areas   enable row level security;
alter table public.tables        enable row level security;
alter table public.qr_tokens     enable row level security;
alter table public.invitations   enable row level security;

-- Floors: org members.
create policy floors_select on public.floors
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy floors_insert on public.floors
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy floors_update on public.floors
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));

-- Dining areas: org members.
create policy dining_areas_select on public.dining_areas
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy dining_areas_insert on public.dining_areas
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy dining_areas_update on public.dining_areas
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));

-- Tables: org members. No hard deletes (is_active = false instead).
create policy tables_select on public.tables
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy tables_insert on public.tables
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy tables_update on public.tables
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));

-- QR tokens: org members (management); public resolution happens through a
-- server-side action, not direct table reads.
create policy qr_tokens_select on public.qr_tokens
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy qr_tokens_insert on public.qr_tokens
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy qr_tokens_update on public.qr_tokens
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));

-- Invitations: org members can read; inserts/updates via server actions.
create policy invitations_select on public.invitations
  for select using (organization_id in (select public.current_user_organization_ids()));
create policy invitations_insert on public.invitations
  for insert with check (organization_id in (select public.current_user_organization_ids()));
create policy invitations_update on public.invitations
  for update using (organization_id in (select public.current_user_organization_ids()))
  with check (organization_id in (select public.current_user_organization_ids()));
