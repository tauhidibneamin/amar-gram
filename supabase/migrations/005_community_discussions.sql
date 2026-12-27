create table if not exists public.comments (
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.submissions(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 body text not null check(char_length(trim(body)) between 2 and 1500),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index if not exists comments_submission_created_idx on public.comments(submission_id,created_at);
alter table public.comments enable row level security;
grant select,insert,update,delete on public.comments to authenticated;
create policy comments_read on public.comments for select to authenticated using (
 status='approved' or user_id=auth.uid() or exists(
  select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
 ) or public.is_admin()
);
create policy comments_insert on public.comments for insert to authenticated with check(user_id=auth.uid() and status='pending');
create policy comments_update on public.comments for update to authenticated using(
 (user_id=auth.uid() and status='pending') or public.is_admin() or exists(
  select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
)) with check(public.is_admin() or exists(
  select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
) or (user_id=auth.uid() and status='pending'));
create policy comments_delete on public.comments for delete to authenticated using(user_id=auth.uid() or public.is_admin() or exists(
 select 1 from public.submissions s where s.id=submission_id and s.village_id is not null and public.is_village_manager(s.village_id)
));
create or replace function public.notify_comment_approval()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare owner_id uuid; item_title text;
begin
 if new.status='approved' and old.status is distinct from new.status then
  select user_id,title into owner_id,item_title from public.submissions where id=new.submission_id;
  if owner_id is not null and owner_id<>new.user_id then
   insert into public.notifications(user_id,submission_id,kind,title,body)
   values(owner_id,new.submission_id,'reply','আপনার তথ্যের নতুন মন্তব্য এসেছে',item_title);
  end if;
 end if;
 return new;
end $$;
drop trigger if exists comment_approval_notification on public.comments;
create trigger comment_approval_notification after update of status on public.comments
for each row execute function public.notify_comment_approval();
