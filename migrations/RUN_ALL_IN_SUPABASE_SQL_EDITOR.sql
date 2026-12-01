-- ====================================================================
-- BrandPulse Tracker: FULL ONE-CLICK DATABASE SETUP & ADMIN SEED
-- Paste and run this ENTIRE file once in:
-- Supabase Dashboard -> SQL Editor -> New query -> Click "Run"
-- ====================================================================

-- 1. Enable UUID Extension
create extension if not exists "uuid-ossp";

-- ====================================================================
-- TABLES
-- ====================================================================

-- Teams
create table if not exists public.teams (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    created_at timestamptz not null default now()
);

-- Team Members
create table if not exists public.team_members (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    user_id uuid references auth.users(id) on delete set null,
    email text not null,
    role text not null check (role in ('admin', 'member', 'client_viewer')),
    status text not null check (status in ('pending', 'active')) default 'pending',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint team_members_team_email_unique unique (team_id, email)
);

-- Projects
create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    name text not null,
    status text not null check (status in ('lead', 'proposal', 'active', 'delivered')) default 'active',
    client_name text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Goals
create table if not exists public.goals (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    title text not null,
    owner_id uuid references auth.users(id) on delete set null,
    parent_goal_id uuid references public.goals(id) on delete cascade,
    target_date date,
    progress numeric not null default 0 check (progress >= 0 and progress <= 100),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Tasks
create table if not exists public.tasks (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    title text not null,
    description text not null default '',
    assignee_id uuid references auth.users(id) on delete set null,
    status text not null check (status in ('todo', 'in_progress', 'review', 'done')) default 'todo',
    deadline date,
    expected_outcome text not null default '',
    feedback_criteria text not null default '',
    actual_hours numeric not null default 0,
    position integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Resources
create table if not exists public.resources (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    title text not null,
    url text,
    content text not null default '',
    tags text[] not null default '{}',
    type text not null default 'document',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Resource Links
create table if not exists public.resource_links (
    id uuid primary key default gen_random_uuid(),
    resource_a_id uuid not null references public.resources(id) on delete cascade,
    resource_b_id uuid not null references public.resources(id) on delete cascade,
    created_at timestamptz not null default now(),
    constraint resource_links_unique unique (resource_a_id, resource_b_id),
    constraint resource_links_distinct check (resource_a_id <> resource_b_id)
);

-- Meetings
create table if not exists public.meetings (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    title text not null default 'Team Sync',
    date timestamptz not null default now(),
    attendees uuid[] not null default '{}',
    notes jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Action Items
create table if not exists public.action_items (
    id uuid primary key default gen_random_uuid(),
    meeting_id uuid not null references public.meetings(id) on delete cascade,
    task_id uuid references public.tasks(id) on delete set null,
    description text not null,
    status text not null check (status in ('pending', 'completed')) default 'pending',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Focus Sessions
create table if not exists public.focus_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    task_id uuid references public.tasks(id) on delete set null,
    duration_seconds integer not null default 0,
    started_at timestamptz not null default now()
);

-- Activity Log
create table if not exists public.activity_log (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    user_id uuid references auth.users(id) on delete set null,
    action text not null,
    entity_type text not null,
    entity_id uuid not null,
    details jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

-- Profiles Table
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null,
    full_name text,
    avatar_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Performance Indexes
create index if not exists idx_team_members_user_team on public.team_members(user_id, team_id);
create index if not exists idx_projects_team on public.projects(team_id);
create index if not exists idx_tasks_project on public.tasks(project_id);
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_assignee on public.tasks(assignee_id);
create index if not exists idx_goals_team on public.goals(team_id);
create index if not exists idx_resources_team on public.resources(team_id);
create index if not exists idx_meetings_team on public.meetings(team_id);
create index if not exists idx_focus_sessions_user on public.focus_sessions(user_id);
create index if not exists idx_activity_log_team on public.activity_log(team_id, created_at desc);

-- ====================================================================
-- RLS HELPER FUNCTIONS
-- ====================================================================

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

-- ====================================================================
-- ROW LEVEL SECURITY POLICIES
-- ====================================================================

-- 1. Profiles RLS
alter table public.profiles enable row level security;
drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
create policy "Profiles are viewable by authenticated users" on public.profiles for select using (auth.role() = 'authenticated');
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- 2. Teams RLS
alter table public.teams enable row level security;
drop policy if exists "Teams are viewable by active members" on public.teams;
create policy "Teams are viewable by active members" on public.teams for select using (public.is_team_member(id));
drop policy if exists "Teams can be created by authenticated users" on public.teams;
create policy "Teams can be created by authenticated users" on public.teams for insert with check (auth.uid() is not null);
drop policy if exists "Teams can be updated by admin" on public.teams;
create policy "Teams can be updated by admin" on public.teams for update using (public.get_team_role(id) = 'admin');
drop policy if exists "Teams can be deleted by admin" on public.teams;
create policy "Teams can be deleted by admin" on public.teams for delete using (public.get_team_role(id) = 'admin');

-- 3. Team Members RLS
alter table public.team_members enable row level security;
drop policy if exists "Team members are viewable by team members" on public.team_members;
create policy "Team members are viewable by team members" on public.team_members for select using (public.is_team_member(team_id) or user_id = auth.uid());
drop policy if exists "Team members can be invited by admin" on public.team_members;
create policy "Team members can be invited by admin" on public.team_members for insert with check (public.get_team_role(team_id) = 'admin' or (select count(*) from public.team_members where team_id = public.team_members.team_id) = 0);
drop policy if exists "Team members can be updated by admin or own self for activation" on public.team_members;
create policy "Team members can be updated by admin or own self for activation" on public.team_members for update using (public.get_team_role(team_id) = 'admin' or user_id = auth.uid());
drop policy if exists "Team members can be removed by admin" on public.team_members;
create policy "Team members can be removed by admin" on public.team_members for delete using (public.get_team_role(team_id) = 'admin');

-- 4. Projects RLS
alter table public.projects enable row level security;
drop policy if exists "Projects viewable by team members" on public.projects;
create policy "Projects viewable by team members" on public.projects for select using (public.is_team_member(team_id));
drop policy if exists "Projects insertable by admin and members" on public.projects;
create policy "Projects insertable by admin and members" on public.projects for insert with check (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Projects updatable by admin and members" on public.projects;
create policy "Projects updatable by admin and members" on public.projects for update using (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Projects deletable by admin" on public.projects;
create policy "Projects deletable by admin" on public.projects for delete using (public.get_team_role(team_id) = 'admin');

-- 5. Goals RLS
alter table public.goals enable row level security;
drop policy if exists "Goals viewable by team members" on public.goals;
create policy "Goals viewable by team members" on public.goals for select using (public.is_team_member(team_id));
drop policy if exists "Goals insertable by admin and members" on public.goals;
create policy "Goals insertable by admin and members" on public.goals for insert with check (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Goals updatable by admin, members, or owner" on public.goals;
create policy "Goals updatable by admin, members, or owner" on public.goals for update using (public.is_team_member(team_id) and (public.get_team_role(team_id) = 'admin' or owner_id = auth.uid() or public.get_team_role(team_id) = 'member'));
drop policy if exists "Goals deletable by admin or owner" on public.goals;
create policy "Goals deletable by admin or owner" on public.goals for delete using (public.is_team_member(team_id) and (public.get_team_role(team_id) = 'admin' or owner_id = auth.uid()));

-- 6. Tasks RLS
alter table public.tasks enable row level security;
drop policy if exists "Tasks viewable by team members via projects" on public.tasks;
create policy "Tasks viewable by team members via projects" on public.tasks for select using (exists (select 1 from public.projects p where p.id = tasks.project_id and public.is_team_member(p.team_id)));
drop policy if exists "Tasks insertable by admin and members" on public.tasks;
create policy "Tasks insertable by admin and members" on public.tasks for insert with check (exists (select 1 from public.projects p where p.id = tasks.project_id and public.is_team_member(p.team_id) and public.get_team_role(p.team_id) in ('admin', 'member')));
drop policy if exists "Tasks updatable by admin and members" on public.tasks;
create policy "Tasks updatable by admin and members" on public.tasks for update using (exists (select 1 from public.projects p where p.id = tasks.project_id and public.is_team_member(p.team_id) and public.get_team_role(p.team_id) in ('admin', 'member')));
drop policy if exists "Tasks deletable by admin or assignee" on public.tasks;
create policy "Tasks deletable by admin or assignee" on public.tasks for delete using (exists (select 1 from public.projects p where p.id = tasks.project_id and public.is_team_member(p.team_id) and (public.get_team_role(p.team_id) = 'admin' or tasks.assignee_id = auth.uid())));

-- 7. Resources RLS
alter table public.resources enable row level security;
drop policy if exists "Resources viewable by team members" on public.resources;
create policy "Resources viewable by team members" on public.resources for select using (public.is_team_member(team_id));
drop policy if exists "Resources insertable by admin and members" on public.resources;
create policy "Resources insertable by admin and members" on public.resources for insert with check (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Resources updatable by admin and members" on public.resources;
create policy "Resources updatable by admin and members" on public.resources for update using (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Resources deletable by admin" on public.resources;
create policy "Resources deletable by admin" on public.resources for delete using (public.get_team_role(team_id) = 'admin');

-- 8. Resource Links RLS
alter table public.resource_links enable row level security;
drop policy if exists "Resource links viewable by team members" on public.resource_links;
create policy "Resource links viewable by team members" on public.resource_links for select using (exists (select 1 from public.resources r where r.id = resource_links.resource_a_id and public.is_team_member(r.team_id)));
drop policy if exists "Resource links insertable by admin and members" on public.resource_links;
create policy "Resource links insertable by admin and members" on public.resource_links for insert with check (exists (select 1 from public.resources r where r.id = resource_links.resource_a_id and public.is_team_member(r.team_id) and public.get_team_role(r.team_id) in ('admin', 'member')));
drop policy if exists "Resource links deletable by admin and members" on public.resource_links;
create policy "Resource links deletable by admin and members" on public.resource_links for delete using (exists (select 1 from public.resources r where r.id = resource_links.resource_a_id and public.is_team_member(r.team_id) and public.get_team_role(r.team_id) in ('admin', 'member')));

-- 9. Meetings RLS
alter table public.meetings enable row level security;
drop policy if exists "Meetings viewable by team members" on public.meetings;
create policy "Meetings viewable by team members" on public.meetings for select using (public.is_team_member(team_id));
drop policy if exists "Meetings insertable by admin and members" on public.meetings;
create policy "Meetings insertable by admin and members" on public.meetings for insert with check (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Meetings updatable by admin and members" on public.meetings;
create policy "Meetings updatable by admin and members" on public.meetings for update using (public.is_team_member(team_id) and public.get_team_role(team_id) in ('admin', 'member'));
drop policy if exists "Meetings deletable by admin" on public.meetings;
create policy "Meetings deletable by admin" on public.meetings for delete using (public.get_team_role(team_id) = 'admin');

-- 10. Action Items RLS
alter table public.action_items enable row level security;
drop policy if exists "Action items viewable by team members" on public.action_items;
create policy "Action items viewable by team members" on public.action_items for select using (exists (select 1 from public.meetings m where m.id = action_items.meeting_id and public.is_team_member(m.team_id)));
drop policy if exists "Action items insertable by admin and members" on public.action_items;
create policy "Action items insertable by admin and members" on public.action_items for insert with check (exists (select 1 from public.meetings m where m.id = action_items.meeting_id and public.is_team_member(m.team_id) and public.get_team_role(m.team_id) in ('admin', 'member')));
drop policy if exists "Action items updatable by admin and members" on public.action_items;
create policy "Action items updatable by admin and members" on public.action_items for update using (exists (select 1 from public.meetings m where m.id = action_items.meeting_id and public.is_team_member(m.team_id) and public.get_team_role(m.team_id) in ('admin', 'member')));
drop policy if exists "Action items deletable by admin and members" on public.action_items;
create policy "Action items deletable by admin and members" on public.action_items for delete using (exists (select 1 from public.meetings m where m.id = action_items.meeting_id and public.is_team_member(m.team_id) and public.get_team_role(m.team_id) in ('admin', 'member')));

-- 11. Focus Sessions RLS
alter table public.focus_sessions enable row level security;
drop policy if exists "Focus sessions viewable by team members" on public.focus_sessions;
create policy "Focus sessions viewable by team members" on public.focus_sessions for select using (user_id = auth.uid() or exists (select 1 from public.team_members tm_me join public.team_members tm_other on tm_me.team_id = tm_other.team_id where tm_me.user_id = auth.uid() and tm_other.user_id = focus_sessions.user_id and tm_me.status = 'active' and tm_other.status = 'active'));
drop policy if exists "Focus sessions insertable by owner" on public.focus_sessions;
create policy "Focus sessions insertable by owner" on public.focus_sessions for insert with check (user_id = auth.uid());
drop policy if exists "Focus sessions updatable by owner" on public.focus_sessions;
create policy "Focus sessions updatable by owner" on public.focus_sessions for update using (user_id = auth.uid());
drop policy if exists "Focus sessions deletable by owner" on public.focus_sessions;
create policy "Focus sessions deletable by owner" on public.focus_sessions for delete using (user_id = auth.uid());

-- 12. Activity Log RLS
alter table public.activity_log enable row level security;
drop policy if exists "Activity log viewable by team members" on public.activity_log;
create policy "Activity log viewable by team members" on public.activity_log for select using (public.is_team_member(team_id));
drop policy if exists "Activity log insertable by triggers and team members" on public.activity_log;
create policy "Activity log insertable by triggers and team members" on public.activity_log for insert with check (public.is_team_member(team_id));

-- ====================================================================
-- AUTOMATED TRIGGERS (TASKS, GOALS, RESOURCES)
-- ====================================================================

create or replace function public.log_task_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_team_id uuid;
  v_action text;
  v_details jsonb;
begin
  select team_id into v_team_id from public.projects where id = NEW.project_id;
  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object('title', NEW.title, 'status', NEW.status, 'project_id', NEW.project_id);
  elsif (TG_OP = 'UPDATE') then
    if (OLD.status <> NEW.status) then
      v_action := 'status_changed';
      v_details := jsonb_build_object('title', NEW.title, 'from', OLD.status, 'to', NEW.status);
    else
      v_action := 'updated';
      v_details := jsonb_build_object('title', NEW.title, 'status', NEW.status);
    end if;
  end if;
  if v_team_id is not null then
    insert into public.activity_log (team_id, user_id, action, entity_type, entity_id, details)
    values (v_team_id, coalesce(auth.uid(), NEW.assignee_id), v_action, 'task', NEW.id, v_details);
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_task_activity on public.tasks;
create trigger trg_task_activity after insert or update on public.tasks for each row execute function public.log_task_activity();

create or replace function public.log_goal_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text;
  v_details jsonb;
begin
  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object('title', NEW.title, 'progress', NEW.progress);
  elsif (TG_OP = 'UPDATE') then
    if (OLD.progress <> NEW.progress) then
      v_action := 'progress_updated';
      v_details := jsonb_build_object('title', NEW.title, 'from', OLD.progress, 'to', NEW.progress);
    else
      v_action := 'updated';
      v_details := jsonb_build_object('title', NEW.title, 'progress', NEW.progress);
    end if;
  end if;
  insert into public.activity_log (team_id, user_id, action, entity_type, entity_id, details)
  values (NEW.team_id, coalesce(auth.uid(), NEW.owner_id), v_action, 'goal', NEW.id, v_details);
  return NEW;
end;
$$;

drop trigger if exists trg_goal_activity on public.goals;
create trigger trg_goal_activity after insert or update on public.goals for each row execute function public.log_goal_activity();

create or replace function public.log_resource_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text;
  v_details jsonb;
begin
  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object('title', NEW.title, 'type', NEW.type);
  elsif (TG_OP = 'UPDATE') then
    v_action := 'updated';
    v_details := jsonb_build_object('title', NEW.title, 'type', NEW.type);
  end if;
  insert into public.activity_log (team_id, user_id, action, entity_type, entity_id, details)
  values (NEW.team_id, auth.uid(), v_action, 'resource', NEW.id, v_details);
  return NEW;
end;
$$;

drop trigger if exists trg_resource_activity on public.resources;
create trigger trg_resource_activity after insert or update on public.resources for each row execute function public.log_resource_activity();

-- ====================================================================
-- AUTH USER ONBOARDING TRIGGER
-- ====================================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_team_count int;
  v_new_team_id uuid;
  v_user_email text;
  v_user_name text;
  v_avatar text;
begin
  v_user_email := lower(NEW.email);
  v_user_name := coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1));
  v_avatar := coalesce(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '');

  -- Create Profile
  insert into public.profiles (id, email, full_name, avatar_url)
  values (NEW.id, v_user_email, v_user_name, v_avatar)
  on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(public.profiles.full_name, excluded.full_name),
      avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
      updated_at = now();

  -- Check if this is the very first user in the whole database
  select count(*) into v_team_count from public.teams;

  if v_team_count = 0 then
    insert into public.teams (name)
    values ('BrandPulse Core')
    returning id into v_new_team_id;

    insert into public.team_members (team_id, user_id, email, role, status)
    values (v_new_team_id, NEW.id, v_user_email, 'admin', 'active');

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
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Enable Realtime
do $$
begin
  alter publication supabase_realtime add table public.tasks;
  alter publication supabase_realtime add table public.activity_log;
  alter publication supabase_realtime add table public.resources;
  alter publication supabase_realtime add table public.team_members;
  alter publication supabase_realtime add table public.projects;
  alter publication supabase_realtime add table public.goals;
exception when others then
  null; -- Ignore if already added
end $$;

-- ====================================================================
-- RPC FUNCTIONS
-- ====================================================================

create or replace function public.invite_teammate(
  p_team_id uuid,
  p_email text,
  p_role text default 'member'
)
returns jsonb language plpgsql security definer set search_path = public as $$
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

  select * into v_existing_member from public.team_members where team_id = p_team_id and lower(email) = v_target_email;

  if found then
    if v_existing_member.status = 'active' then
      return jsonb_build_object('success', false, 'error', 'This user is already an active member of this team');
    else
      update public.team_members set role = p_role, updated_at = now() where id = v_existing_member.id;
      return jsonb_build_object('success', true, 'message', 'Pending invite updated for ' || v_target_email);
    end if;
  end if;

  select id into v_existing_user_id from auth.users where lower(email) = v_target_email;

  if v_existing_user_id is not null then
    insert into public.team_members (team_id, user_id, email, role, status)
    values (p_team_id, v_existing_user_id, v_target_email, p_role, 'active')
    returning id into v_new_id;
    return jsonb_build_object('success', true, 'message', 'User added to team as ' || p_role);
  else
    insert into public.team_members (team_id, email, role, status)
    values (p_team_id, v_target_email, p_role, 'pending')
    returning id into v_new_id;
    return jsonb_build_object('success', true, 'message', 'Invitation created. User will be linked upon sign-in.');
  end if;
end;
$$;

create or replace function public.sync_goal_progress(p_goal_id uuid)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  v_avg_progress numeric;
begin
  select coalesce(round(avg(progress), 1), 0) into v_avg_progress from public.goals where parent_goal_id = p_goal_id;
  update public.goals set progress = v_avg_progress, updated_at = now() where id = p_goal_id;
  return v_avg_progress;
end;
$$;

-- ====================================================================
-- ADMIN SEED FOR varadpendkar@gmail.com
-- ====================================================================

DO $$
DECLARE
  v_team_id uuid;
  v_user_id uuid;
  v_user_name text;
  v_avatar text;
BEGIN
  -- 1. Ensure Team exists
  SELECT id INTO v_team_id FROM public.teams LIMIT 1;
  IF v_team_id IS NULL THEN
    INSERT INTO public.teams (name) VALUES ('BrandPulse Core') RETURNING id INTO v_team_id;
    INSERT INTO public.projects (team_id, name, status, client_name) VALUES (v_team_id, 'Brand Strategy & Identity', 'active', 'BrandPulse');
  END IF;

  -- 2. Find auth user for varadpendkar@gmail.com
  SELECT id, 
         coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', 'Varad Pendkar'),
         coalesce(raw_user_meta_data->>'avatar_url', raw_user_meta_data->>'picture', '')
  INTO v_user_id, v_user_name, v_avatar
  FROM auth.users 
  WHERE lower(email) = 'varadpendkar@gmail.com'
  LIMIT 1;

  -- 3. Upsert Profile
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (v_user_id, 'varadpendkar@gmail.com', v_user_name, v_avatar)
    ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, avatar_url = EXCLUDED.avatar_url;
  END IF;

  -- 4. Set as Admin with ACTIVE status in team_members
  INSERT INTO public.team_members (team_id, user_id, email, role, status)
  VALUES (v_team_id, v_user_id, 'varadpendkar@gmail.com', 'admin', 'active')
  ON CONFLICT (team_id, email) DO UPDATE 
  SET role = 'admin', 
      status = 'active', 
      user_id = coalesce(team_members.user_id, EXCLUDED.user_id),
      updated_at = now();

  RAISE NOTICE 'Successfully configured varadpendkar@gmail.com as ADMIN of team %', v_team_id;
END $$;
