grant select on public.comments to anon, authenticated;
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to anon, authenticated using (
 status='approved' or user_id=auth.uid() or exists(
  select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
 ) or public.is_admin()
);
