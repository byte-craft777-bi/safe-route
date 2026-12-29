-- Starter RLS & moderation columns for public.hazards
-- Review against your auth model before executing in Supabase SQL Editor.

alter table if exists public.hazards
  add column if not exists flag_count integer not null default 0,
  add column if not exists moderation_status text not null default 'active';

alter table if exists public.hazards enable row level security;

-- Example read policy (adjust if you only want active/non-archived rows)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'hazards' and policyname = 'hazards_public_read'
  ) then
    create policy hazards_public_read
      on public.hazards
      for select
      using (moderation_status = 'active' and is_archived = false);
  end if;
end $$;
