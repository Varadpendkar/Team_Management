-- 007_fix_profile_fks_and_task_goal_id.sql
-- 1. Backfill any auth.users missing from public.profiles so FK constraints succeed
insert into public.profiles (id, email, full_name, avatar_url)
select
  u.id,
  lower(u.email),
  coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)),
  coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture', '')
from auth.users u
on conflict (id) do nothing;

-- 2. Re-point foreign keys from auth.users(id) to public.profiles(id)
--    so PostgREST can resolve .select('*, owner:profiles(*)') and similar joins

-- goals.owner_id -> public.profiles(id)
alter table public.goals drop constraint if exists goals_owner_id_fkey;
alter table public.goals
  add constraint goals_owner_id_fkey
  foreign key (owner_id) references public.profiles(id) on delete set null;

-- tasks.assignee_id -> public.profiles(id)
alter table public.tasks drop constraint if exists tasks_assignee_id_fkey;
alter table public.tasks
  add constraint tasks_assignee_id_fkey
  foreign key (assignee_id) references public.profiles(id) on delete set null;

-- team_members.user_id -> public.profiles(id)
alter table public.team_members drop constraint if exists team_members_user_id_fkey;
alter table public.team_members
  add constraint team_members_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

-- focus_sessions.user_id -> public.profiles(id)
alter table public.focus_sessions drop constraint if exists focus_sessions_user_id_fkey;
alter table public.focus_sessions
  add constraint focus_sessions_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete cascade;

-- activity_log.user_id -> public.profiles(id)
alter table public.activity_log drop constraint if exists activity_log_user_id_fkey;
alter table public.activity_log
  add constraint activity_log_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

-- 3. Add nullable goal_id column to tasks to link tasks under goals
alter table public.tasks
  add column if not exists goal_id uuid references public.goals(id) on delete set null;

create index if not exists idx_tasks_goal on public.tasks(goal_id);

-- 4. Reload PostgREST schema cache so new relationships are available immediately
notify pgrst, 'reload schema';
