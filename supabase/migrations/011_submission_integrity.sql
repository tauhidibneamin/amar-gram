do $$
begin
 if not exists(select 1 from pg_constraint where conname='submission_image_owner_path') then
  alter table public.submissions add constraint submission_image_owner_path
   check(image_path is null or split_part(image_path,'/',1)=user_id::text);
 end if;
end $$;

create or replace function public.sync_submission_village_name()
returns trigger language plpgsql set search_path = ''
as $$
declare canonical_name text;
begin
 if new.village_id is not null then
  select name into canonical_name from public.villages where id=new.village_id;
  if canonical_name is null then raise exception 'Selected village does not exist'; end if;
  new.village := canonical_name;
 end if;
 return new;
end $$;
drop trigger if exists sync_submission_village_name_trigger on public.submissions;
create trigger sync_submission_village_name_trigger
before insert or update of village_id,village on public.submissions
for each row execute function public.sync_submission_village_name();
