alter table if exists public.hazards
  add column if not exists flag_count integer not null default 0,
  add column if not exists moderation_status text not null default 'active',
  add column if not exists expires_at timestamptz,
  add column if not exists is_archived boolean not null default false,
  add column if not exists corroboration_count integer not null default 1;

alter table if exists public.hazards enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'hazards' and policyname = 'hazards_select_active'
  ) then
    create policy hazards_select_active
      on public.hazards
      for select
      using (
        is_archived = false
        and coalesce(moderation_status, 'active') = 'active'
        and (expires_at is null or expires_at > now())
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'hazards' and policyname = 'hazards_insert_anon_or_auth'
  ) then
    create policy hazards_insert_anon_or_auth
      on public.hazards
      for insert
      with check (true);
  end if;
end $$;

create or replace function public.corroborate_hazard(target_id uuid)
returns void
language sql
security definer
as $$
  update public.hazards
  set corroboration_count = coalesce(corroboration_count, 1) + 1
  where id = target_id;
$$;
