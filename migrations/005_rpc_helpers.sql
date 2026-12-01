-- 005_rpc_helpers.sql
-- RPC Helpers for team management, invite resolution, and goal progress recalculation

-- 1. Invite Teammate function (admin only)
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
  -- Validate caller is admin of the team
  v_caller_role := public.get_team_role(p_team_id);
  if v_caller_role <> 'admin' then
    return jsonb_build_object('success', false, 'error', 'Only team admins can invite members');
  end if;

  v_target_email := lower(trim(p_email));

  if v_target_email = '' or v_target_email not like '%@%' then
    return jsonb_build_object('success', false, 'error', 'Invalid email address');
  end if;

  -- Check if already a member or invited
  select * into v_existing_member
  from public.team_members
  where team_id = p_team_id and lower(email) = v_target_email;

  if found then
    if v_existing_member.status = 'active' then
      return jsonb_build_object('success', false, 'error', 'This user is already an active member of this team');
    else
      -- Update role if re-inviting with a different role
      update public.team_members
      set role = p_role, updated_at = now()
      where id = v_existing_member.id;
      return jsonb_build_object('success', true, 'message', 'Pending invite updated for ' || v_target_email);
    end if;
  end if;

  -- Check if user already exists in auth.users
  select id into v_existing_user_id
  from auth.users
  where lower(email) = v_target_email;

  if v_existing_user_id is not null then
    -- User already exists: link immediately and set status to active
    insert into public.team_members (team_id, user_id, email, role, status)
    values (p_team_id, v_existing_user_id, v_target_email, p_role, 'active')
    returning id into v_new_id;

    return jsonb_build_object('success', true, 'message', 'User added to team as ' || p_role);
  else
    -- User has not registered yet: create pending invite
    insert into public.team_members (team_id, email, role, status)
    values (p_team_id, v_target_email, p_role, 'pending')
    returning id into v_new_id;

    return jsonb_build_object('success', true, 'message', 'Invitation created. User will be linked upon sign-in.');
  end if;
end;
$$;

-- 2. Recalculate goal progress function
create or replace function public.sync_goal_progress(p_goal_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avg_progress numeric;
begin
  -- For goals with sub-goals (milestones), average their progress
  select coalesce(round(avg(progress), 1), 0)
  into v_avg_progress
  from public.goals
  where parent_goal_id = p_goal_id;

  update public.goals
  set progress = v_avg_progress,
      updated_at = now()
  where id = p_goal_id;

  return v_avg_progress;
end;
$$;
