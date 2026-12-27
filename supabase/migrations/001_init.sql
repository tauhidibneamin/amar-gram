create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'user' check (role in ('user','admin'))
);
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null check (category in ('agriculture','seeds','plants','waste','market','services','questions')),
  village text not null check (char_length(village) between 1 and 80),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 3000),
  contact text check (contact is null or contact ~ '^[0-9+ -]{6,20}$'),
  contact_public_consent boolean not null default false,
  constraint contact_requires_consent check (contact is null or contact_public_consent = true),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
create function public.new_profile() returns trigger language plpgsql security definer set search_path = '' as
$$ begin insert into public.profiles (id) values (new.id); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_profile();

alter table public.profiles enable row level security;
alter table public.submissions enable row level security;
grant select on public.profiles to authenticated;
grant select on public.submissions to anon, authenticated;
grant insert, update, delete on public.submissions to authenticated;

create policy own_profile on public.profiles for select using (id = auth.uid());
create policy read_items on public.submissions for select using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy add_items on public.submissions for insert to authenticated with check (user_id = auth.uid() and status = 'pending');
create policy edit_items on public.submissions for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (public.is_admin() or (user_id = auth.uid() and status = 'pending'));
create policy delete_items on public.submissions for delete to authenticated using (user_id = auth.uid() or public.is_admin());
