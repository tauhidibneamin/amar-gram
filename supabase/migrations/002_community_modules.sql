-- Amar Gram: multi-village, media, map coordinates and in-app notifications.
create extension if not exists pgcrypto;

create table if not exists public.villages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 100),
  district text not null default '',
  upazila text not null default '',
  slug text not null unique,
  description text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.village_members (
  village_id uuid not null references public.villages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','moderator','admin')),
  created_at timestamptz not null default now(),
  primary key (village_id,user_id)
);
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists default_village_id uuid references public.villages(id) on delete set null;
alter table public.submissions add column if not exists village_id uuid references public.villages(id) on delete set null;
alter table public.submissions add column if not exists latitude double precision;
alter table public.submissions add column if not exists longitude double precision;
alter table public.submissions add column if not exists image_path text;
alter table public.submissions add constraint submissions_latitude_range check (latitude is null or latitude between -90 and 90);
alter table public.submissions add constraint submissions_longitude_range check (longitude is null or longitude between -180 and 180);
create index if not exists submissions_village_created_idx on public.submissions(village_id,created_at desc);
create index if not exists submissions_location_idx on public.submissions(latitude,longitude) where latitude is not null and longitude is not null;
create index if not exists village_members_user_idx on public.village_members(user_id);

create or replace function public.is_village_manager(target_village uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.village_members vm
    where vm.village_id = target_village and vm.user_id = auth.uid()
      and vm.role in ('moderator','admin')
  )
$$;

alter table public.villages enable row level security;
alter table public.village_members enable row level security;
grant select on public.villages to anon, authenticated;
grant insert,update,delete on public.villages to authenticated;
grant select on public.village_members to authenticated;
grant insert,update,delete on public.village_members to authenticated;
create policy villages_read on public.villages for select using (true);
create policy villages_admin_insert on public.villages for insert to authenticated with check (public.is_admin());
create policy villages_admin_update on public.villages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy villages_admin_delete on public.villages for delete to authenticated using (public.is_admin());
create policy village_members_read on public.village_members for select to authenticated using (user_id = auth.uid() or public.is_admin() or public.is_village_manager(village_id));
create policy village_members_admin_insert on public.village_members for insert to authenticated with check (public.is_admin() or public.is_village_manager(village_id));
create policy village_members_admin_update on public.village_members for update to authenticated using (public.is_admin() or public.is_village_manager(village_id)) with check (public.is_admin() or public.is_village_manager(village_id));
create policy village_members_admin_delete on public.village_members for delete to authenticated using (public.is_admin() or public.is_village_manager(village_id));

-- Existing global admins keep their permissions. Village managers can moderate
-- only content belonging to villages they manage.
drop policy if exists edit_items on public.submissions;
create policy edit_items on public.submissions for update to authenticated
  using (user_id = auth.uid() or public.is_admin() or (village_id is not null and public.is_village_manager(village_id)))
  with check (public.is_admin() or (user_id = auth.uid() and status = 'pending') or (village_id is not null and public.is_village_manager(village_id)));

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  submission_id uuid references public.submissions(id) on delete cascade,
  kind text not null check (kind in ('approved','rejected','reply','system')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id,created_at desc);
alter table public.notifications enable row level security;
grant select,update on public.notifications to authenticated;
create policy notifications_read_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update_own on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.notify_submission_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status and new.status in ('approved','rejected') then
    insert into public.notifications(user_id,submission_id,kind,title,body)
    values(new.user_id,new.id,new.status,
      case when new.status='approved' then 'আপনার তথ্য প্রকাশিত হয়েছে' else 'আপনার তথ্য অনুমোদিত হয়নি' end,
      new.title);
  end if;
  return new;
end $$;
drop trigger if exists submission_status_notification on public.submissions;
create trigger submission_status_notification after update of status on public.submissions
for each row execute function public.notify_submission_status();

-- Private storage: uploads are visible only through signed URLs requested by
-- users allowed to read the corresponding submission. Storage RLS restricts
-- upload/delete to a user's own UUID folder.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('submission-media','submission-media',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy submission_media_read on storage.objects for select to authenticated
using (bucket_id='submission-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy submission_media_upload on storage.objects for insert to authenticated
with check (bucket_id='submission-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy submission_media_delete on storage.objects for delete to authenticated
using (bucket_id='submission-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- Basic per-user village selection. A user may select a village only when
-- it exists; memberships are managed by global administrators.
