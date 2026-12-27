create policy submission_media_read_approved on storage.objects for select to anon, authenticated
using (bucket_id='submission-media' and exists (
  select 1 from public.submissions s
  where s.image_path = name and s.status = 'approved'
));
