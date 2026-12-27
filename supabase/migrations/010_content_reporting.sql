create table if not exists public.content_reports (
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.submissions(id) on delete cascade,
 reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 reason text not null check(reason in ('spam','misinformation','privacy','harassment','unsafe','other')),
 details text not null default '' check(char_length(details)<=700),
 status text not null default 'open' check(status in ('open','resolved','dismissed')),
 created_at timestamptz not null default now(),
 resolved_at timestamptz
);
create index if not exists content_reports_status_created_idx on public.content_reports(status,created_at);
alter table public.content_reports enable row level security;
grant select,insert,update on public.content_reports to authenticated;
create policy reports_insert_own on public.content_reports for insert to authenticated
with check(reporter_id=auth.uid() and status='open');
create policy reports_read_managers on public.content_reports for select to authenticated using(
 reporter_id=auth.uid() or public.is_admin() or exists(
  select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
 )
);
create policy reports_update_managers on public.content_reports for update to authenticated using(
 public.is_admin() or exists(select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id))
) with check(public.is_admin() or exists(
 select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
));
