-- Additive migration for existing v0.6 installations. Run before upgrading.
begin;
create table if not exists public.nail_objects (
 key text primary key check(key ~ '^[a-f0-9]{64}$'),
 value jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.nail_objects enable row level security;
revoke all on public.nail_objects from public, anon, authenticated;
grant select,insert on public.nail_objects to service_role;
commit;
