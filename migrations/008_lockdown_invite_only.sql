-- 008_lockdown_invite_only.sql
-- Lock down workspace access to invited/active members only (DB + RLS + Trigger)

-- 1. Ensure status and invited_email columns exist on team_members
alter table public.team_members
  add column if not exists status text not null default 'pending' check (status in ('pending', 'active'));

alter table public.team_members
  add column if not exists invited_email text;

-- Backfill invited_email from existing email column
update public.team_members
set invited_email = lower(email)
where invited_email is null and email is not null;

create index if not exists idx_team_members_invited_email_status
  on public.team_members(lower(invited_email), status);

-- 2. Update invite_teammate RPC to populate both email and invited_email
create or replace function public.invite_teammate(
  p_team_id uuid,
  p_email text,
  p_role text default 'member'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_role text;
  v_target_email text;
  v_existing_member public.team_members%rowtype;
  v_existing_user_id uuid;
  v_new_id uuid;
begin
  v_caller_role := public.get_team_role(p_team_id);
  if v_caller_role <> 'admin' then
    return jsonb_build_object('success', false, 'error', 'Only team admins can invite members');
  end if;

  v_target_email := lower(trim(p_email));
  if v_target_email = '' or v_target_email not like '%@%' then
    return jsonb_build_object('success', false, 'error', 'Invalid email address');
  end if;

  select * into v_existing_member
  from public.team_members
  where team_id = p_team_id
    and (lower(invited_email) = v_target_email or lower(email) = v_target_email);

  if found then
    if v_existing_member.status = 'active' then
      return jsonb_build_object('success', false, 'error', 'This user is already an active member of this team');
    else
      update public.team_members
      set role = p_role,
          invited_email = v_target_email,
          updated_at = now()
      where id = v_existing_member.id;
      return jsonb_build_object('success', true, 'message', 'Pending invite updated for ' || v_target_email);
    end if;
  end if;

  select id into v_existing_user_id
  from auth.users
  where lower(email) = v_target_email;

  if v_existing_user_id is not null then
    insert into public.team_members (team_id, user_id, email, invited_email, role, status)
    values (p_team_id, v_existing_user_id, v_target_email, v_target_email, p_role, 'pending')
    returning id into v_new_id;
    return jsonb_build_object('success', true, 'message', 'Pending invite created for ' || v_target_email || '. They will be activated on next sign-in.');
  else
    insert into public.team_members (team_id, email, invited_email, role, status)
    values (p_team_id, v_target_email, v_target_email, p_role, 'pending')
    returning id into v_new_id;
    return jsonb_build_object('success', true, 'message', 'Invitation created for ' || v_target_email || '.');
  end if;
end;
$$;

-- 3. Update handle_new_user() trigger so uninvited users do NOT get profiles or teams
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
  v_has_pending_invite boolean;
begin
  v_user_email := lower(NEW.email);
  v_user_name := coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1));
  v_avatar := coalesce(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '');

  select count(*) into v_team_count from public.teams;

  if v_team_count = 0 then
    -- One-time bootstrap case: very first user ever
    insert into public.profiles (id, email, full_name, avatar_url)
    values (NEW.id, v_user_email, v_user_name, v_avatar)
    on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        updated_at = now();

    insert into public.teams (name)
    values ('BrandPulse Core')
    returning id into v_new_team_id;

    insert into public.team_members (team_id, user_id, email, invited_email, role, status)
    values (v_new_team_id, NEW.id, v_user_email, v_user_email, 'admin', 'active');

    insert into public.projects (team_id, name, status, client_name)
    values (v_new_team_id, 'Brand Strategy & Identity', 'active', 'BrandPulse');
  else
    -- Only create profile & activate if a pending invite exists for this email
    select exists (
      select 1 from public.team_members
      where (lower(invited_email) = v_user_email or lower(email) = v_user_email)
        and status = 'pending'
    ) into v_has_pending_invite;

    if v_has_pending_invite then
      insert into public.profiles (id, email, full_name, avatar_url)
      values (NEW.id, v_user_email, v_user_name, v_avatar)
      on conflict (id) do update
      set email = excluded.email,
          full_name = coalesce(public.profiles.full_name, excluded.full_name),
          avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
          updated_at = now();

      update public.team_members
      set user_id = NEW.id,
          status = 'active',
          updated_at = now()
      where (lower(invited_email) = v_user_email or lower(email) = v_user_email)
        and status = 'pending';
    end if;
  end if;

  return NEW;
end;
$$;

-- 4. Defense-in-depth RLS enforcement requiring status = 'active'
create or replace function public.is_team_member(check_team_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.team_members
    where team_id = check_team_id
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.get_team_role(check_team_id uuid)
returns text
language sql
security definer
set search_path = public
stable
as $$
  select role
  from public.team_members
  where team_id = check_team_id
    and user_id = auth.uid()
    and status = 'active'
  limit 1;
$$;

-- Lock down client-side team creation to bootstrap-only
drop policy if exists "Teams can be created by authenticated users" on public.teams;
create policy "Teams can only be created during initial bootstrap"
  on public.teams for insert
  with check (
    auth.uid() is not null
    and (select count(*) from public.teams) = 0
  );

-- Lock down team_members viewing & insertion so pending/uninvited users cannot self-activate
drop policy if exists "Team members are viewable by team members" on public.team_members;
create policy "Team members are viewable by active team members"
  on public.team_members for select
  using (public.is_team_member(team_id));

drop policy if exists "Team members can be invited by admin" on public.team_members;
create policy "Team members can be invited by admin"
  on public.team_members for insert
  with check (public.get_team_role(team_id) = 'admin');

drop policy if exists "Team members can be updated by admin or own self for activation" on public.team_members;
create policy "Team members can be updated by admin only"
  on public.team_members for update
  using (public.get_team_role(team_id) = 'admin');

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';
