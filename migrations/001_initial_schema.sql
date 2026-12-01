-- 001_initial_schema.sql
-- BrandPulse Tracker Schema

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. TEAMS
create table if not exists public.teams (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    created_at timestamptz not null default now()
);

-- 2. TEAM MEMBERS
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

-- 3. PROJECTS
create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.teams(id) on delete cascade,
    name text not null,
    status text not null check (status in ('lead', 'proposal', 'active', 'delivered')) default 'active',
    client_name text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 4. GOALS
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

-- 5. TASKS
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

-- 6. RESOURCES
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

-- 7. RESOURCE LINKS
create table if not exists public.resource_links (
    id uuid primary key default gen_random_uuid(),
    resource_a_id uuid not null references public.resources(id) on delete cascade,
    resource_b_id uuid not null references public.resources(id) on delete cascade,
    created_at timestamptz not null default now(),
    constraint resource_links_unique unique (resource_a_id, resource_b_id),
    constraint resource_links_distinct check (resource_a_id <> resource_b_id)
);

-- 8. MEETINGS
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

-- 9. ACTION ITEMS
create table if not exists public.action_items (
    id uuid primary key default gen_random_uuid(),
    meeting_id uuid not null references public.meetings(id) on delete cascade,
    task_id uuid references public.tasks(id) on delete set null,
    description text not null,
    status text not null check (status in ('pending', 'completed')) default 'pending',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 10. FOCUS SESSIONS
create table if not exists public.focus_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    task_id uuid references public.tasks(id) on delete set null,
    duration_seconds integer not null default 0,
    started_at timestamptz not null default now()
);

-- 11. ACTIVITY LOG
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

-- Indexes for performance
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
