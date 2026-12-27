-- Amar Gram: safe lost-and-found and local tourism / travelogue categories.
alter table public.submissions drop constraint if exists submissions_category_check;
alter table public.submissions add constraint submissions_category_check check (category in (
 'agriculture','seeds','plants','waste','market','services','questions',
 'fisheries','livestock','education','jobs','infrastructure','culture',
 'disaster','public-services','lost-found','tourism','travelogues'
));
