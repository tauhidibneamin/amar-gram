-- Permit village moderators to inspect submissions in villages they manage.
drop policy if exists read_items on public.submissions;
create policy read_items on public.submissions for select
using (
  status = 'approved'
  or user_id = auth.uid()
  or public.is_admin()
  or (village_id is not null and public.is_village_manager(village_id))
);
