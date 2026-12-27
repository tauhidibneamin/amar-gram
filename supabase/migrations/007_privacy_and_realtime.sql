alter table public.submissions add column if not exists location_public_consent boolean not null default false;
alter table public.submissions add column if not exists image_public_consent boolean not null default false;
alter table public.submissions add constraint location_requires_public_consent
 check ((latitude is null and longitude is null) or (latitude is not null and longitude is not null and location_public_consent));
alter table public.submissions add constraint image_requires_public_consent
 check (image_path is null or image_public_consent);
drop policy if exists submission_media_read_approved on storage.objects;
create policy submission_media_read_approved on storage.objects for select to anon, authenticated
using (bucket_id='submission-media' and exists (
  select 1 from public.submissions s
  where s.image_path = name and s.status = 'approved' and s.image_public_consent = true
));
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
