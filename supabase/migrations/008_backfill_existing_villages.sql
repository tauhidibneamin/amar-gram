-- Backfill a village directory for previously submitted free-text village names.
insert into public.villages(name,slug)
select distinct trim(s.village),
       'legacy-' || substr(md5(lower(trim(s.village))),1,16)
from public.submissions s
where trim(s.village) <> ''
  and not exists (select 1 from public.villages v where lower(trim(v.name)) = lower(trim(s.village)))
on conflict(slug) do nothing;

update public.submissions s
set village_id = v.id
from public.villages v
where s.village_id is null
  and lower(trim(s.village)) = lower(trim(v.name));
