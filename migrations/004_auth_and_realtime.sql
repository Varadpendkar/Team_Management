-- 004_auth_and_realtime.sql
-- User Profiles, Automatic Team Bootstrapping / Invite Linking, and Realtime Publications

-- 1. PROFILES TABLE
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null,
    full_name text,
    avatar_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 2. AUTOMATIC USER CREATION & INVITE RESOLUTION TRIGGER
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_team_count int;
  v_new_team_id uuid;
  v_user_email text;
  v_user_name text;
  v_avatar text;
  v_pending_id uuid;
begin
  v_user_email := lower(NEW.email);
  v_user_name := coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1));
  v_avatar := coalesce(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '');

  -- 1. Create Profile
  insert into public.profiles (id, email, full_name, avatar_url)
  values (NEW.id, v_user_email, v_user_name, v_avatar)
  on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(public.profiles.full_name, excluded.full_name),
      avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
      updated_at = now();

  -- 2. Check if this is the very first user in the whole database
  select count(*) into v_team_count from public.teams;

  if v_team_count = 0 then
    -- First user ever: automatically bootstrap the initial team and assign admin role
    insert into public.teams (name)
    values ('BrandPulse Core')
    returning id into v_new_team_id;

    insert into public.team_members (team_id, user_id, email, role, status)
    values (v_new_team_id, NEW.id, v_user_email, 'admin', 'active');

    -- Create initial sample project
    insert into public.projects (team_id, name, status, client_name)
    values (v_new_team_id, 'Brand Strategy & Identity', 'active', 'BrandPulse');

  else
    -- Subsequent user: check if there is a pending invite for this email
    update public.team_members
    set user_id = NEW.id,
        status = 'active',
        updated_at = now()
    where lower(email) = v_user_email
      and status = 'pending';

  end if;

  return NEW;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. ENABLE REALTIME ON KEY TABLES
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.activity_log;
alter publication supabase_realtime add table public.resources;
alter publication supabase_realtime add table public.team_members;
alter publication supabase_realtime add table public.projects;
alter publication supabase_realtime add table public.goals;
