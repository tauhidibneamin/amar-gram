grant update(display_name,default_village_id) on public.profiles to authenticated;
create policy update_own_profile on public.profiles for update to authenticated
using (id=auth.uid()) with check (id=auth.uid());
