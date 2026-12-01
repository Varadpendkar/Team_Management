-- 006_grant_permissions.sql
-- Run this in Supabase SQL Editor to grant table/schema access to Supabase roles
-- (RLS policies still enforce row-level access control on every table)

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all functions in schema public to anon, authenticated, service_role;

-- Ensure default privileges for any future tables/functions
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

-- Ensure BrandPulse Core team and varadpendkar@gmail.com admin membership exist
do $$
declare
  v_team_id uuid;
  v_user_id uuid;
  v_user_name text;
  v_avatar text;
begin
  select id into v_team_id from public.teams limit 1;
  if v_team_id is null then
    insert into public.teams (name) values ('BrandPulse Core') returning id into v_team_id;
    insert into public.projects (team_id, name, status, client_name)
    values (v_team_id, 'Brand Strategy & Identity', 'active', 'BrandPulse');
  end if;

  select id,
         coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', 'Varad Pendkar'),
         coalesce(raw_user_meta_data->>'avatar_url', raw_user_meta_data->>'picture', '')
  into v_user_id, v_user_name, v_avatar
  from auth.users
  where lower(email) = 'varadpendkar@gmail.com'
  limit 1;

  if v_user_id is not null then
    insert into public.profiles (id, email, full_name, avatar_url)
    values (v_user_id, 'varadpendkar@gmail.com', v_user_name, v_avatar)
    on conflict (id) do update set email = excluded.email, full_name = excluded.full_name, avatar_url = excluded.avatar_url;
  end if;

  insert into public.team_members (team_id, user_id, email, role, status)
  values (v_team_id, v_user_id, 'varadpendkar@gmail.com', 'admin', 'active')
  on conflict (team_id, email) do update
  set role = 'admin',
      status = 'active',
      user_id = coalesce(team_members.user_id, excluded.user_id),
      updated_at = now();
end $$;
