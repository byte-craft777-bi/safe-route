-- Add expiration & corroboration columns to your community reports table
-- Replace `community_reports` if your table is named differently.

alter table if exists public.community_reports
  add column if not exists expires_at timestamptz,
  add column if not exists is_archived boolean not null default false,
  add column if not exists corroboration_count integer not null default 1;

create index if not exists idx_community_reports_active
  on public.community_reports (is_archived, expires_at desc);

-- Example helper view for active live reports only
create or replace view public.active_community_reports as
select *
from public.community_reports
where is_archived = false
  and (expires_at is null or expires_at > now());
