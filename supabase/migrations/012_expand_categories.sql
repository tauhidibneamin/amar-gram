-- Amar Gram: expand community information categories.
-- Run once AFTER SETUP_AFTER_001.sql has succeeded.
alter table public.submissions
  drop constraint if exists submissions_category_check;

alter table public.submissions
  add constraint submissions_category_check
  check (category in (
    'agriculture','seeds','plants','waste','market','services','questions',
    'fisheries','livestock','education','jobs','infrastructure','culture',
    'disaster','public-services'
  ));
