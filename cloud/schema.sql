-- One dedicated Supabase project per owner. Never expose the backend key.
begin;
create table public.nail_v6 (
 id integer primary key check(id=1),
 version bigint not null check(version>0),
 revision bigint not null check(revision>0),
 auth jsonb not null,
 doc jsonb not null,
 events jsonb not null,
 mode text not null check(mode in ('private','password','public')),
 epoch text not null,
 edition jsonb
);
alter table public.nail_v6 enable row level security;
revoke all on public.nail_v6 from public, anon, authenticated;
grant select,insert,update on public.nail_v6 to service_role;
commit;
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
