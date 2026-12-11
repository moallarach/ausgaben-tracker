-- ============================================================================
-- Ausgaben-Tracker & Monatsauswertung – Supabase Setup
-- ----------------------------------------------------------------------------
-- Ausführen im Supabase Dashboard: SQL Editor -> New query -> gesamten Inhalt
-- einfügen -> "Run". Das Skript ist mehrfach ausführbar (idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabellen
-- ----------------------------------------------------------------------------

create table if not exists public.expenses (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  category text not null default 'other'
    check (category in ('rent', 'groceries', 'transport', 'leisure', 'health', 'other')),
  description text not null default '',
  is_recurring boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  currency text not null default 'EUR'
    check (currency in ('EUR', 'USD', 'MAD', 'CHF', 'GBP')),
  budget_limits jsonb not null default '{}'::jsonb,
  theme text not null default 'light' check (theme in ('light', 'dark')),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. Indizes für schnelle Monatsabfragen
-- ----------------------------------------------------------------------------

create index if not exists expenses_user_date_idx
  on public.expenses (user_id, date desc);

create index if not exists expenses_user_created_idx
  on public.expenses (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 3. updated_at automatisch pflegen
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists expenses_set_updated_at on public.expenses;
create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

drop trigger if exists settings_set_updated_at on public.settings;
create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Row Level Security: Jeder sieht ausschließlich seine eigenen Daten
-- ----------------------------------------------------------------------------

alter table public.expenses enable row level security;
alter table public.settings enable row level security;

drop policy if exists expenses_select_own on public.expenses;
create policy expenses_select_own on public.expenses
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists expenses_insert_own on public.expenses;
create policy expenses_insert_own on public.expenses
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists expenses_update_own on public.expenses;
create policy expenses_update_own on public.expenses
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists expenses_delete_own on public.expenses;
create policy expenses_delete_own on public.expenses
  for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists settings_select_own on public.settings;
create policy settings_select_own on public.settings
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists settings_insert_own on public.settings;
create policy settings_insert_own on public.settings
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists settings_update_own on public.settings;
create policy settings_update_own on public.settings
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists settings_delete_own on public.settings;
create policy settings_delete_own on public.settings
  for delete to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. Rechte für die API (anon darf nichts, authenticated darf per RLS)
-- ----------------------------------------------------------------------------

revoke all on public.expenses from anon;
revoke all on public.settings from anon;

grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.settings to authenticated;

-- Wichtig für Realtime-Löschungen: vollständige Zeile im WAL,
-- damit auch andere Geräte das Löschen sofort mitbekommen.
alter table public.expenses replica identity full;

-- ----------------------------------------------------------------------------
-- 6. Realtime für Live-Synchronisation zwischen Geräten aktivieren
-- ----------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.expenses;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.settings;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
