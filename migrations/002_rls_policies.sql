-- 002_rls_policies.sql
-- Enable Row Level Security on ALL tables

-- Helper function to check team membership with security definer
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

-- Helper function to get user role in team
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

-- 1. TEAMS RLS
alter table public.teams enable row level security;

create policy "Teams are viewable by active members"
  on public.teams for select
  using (public.is_team_member(id));

create policy "Teams can be created by authenticated users"
  on public.teams for insert
  with check (auth.uid() is not null);

create policy "Teams can be updated by admin"
  on public.teams for update
  using (public.get_team_role(id) = 'admin');

create policy "Teams can be deleted by admin"
  on public.teams for delete
  using (public.get_team_role(id) = 'admin');

-- 2. TEAM MEMBERS RLS
alter table public.team_members enable row level security;

create policy "Team members are viewable by team members"
  on public.team_members for select
  using (public.is_team_member(team_id) or user_id = auth.uid());

create policy "Team members can be invited by admin"
  on public.team_members for insert
  with check (
    public.get_team_role(team_id) = 'admin' 
    or (select count(*) from public.team_members where team_id = public.team_members.team_id) = 0
  );

create policy "Team members can be updated by admin or own self for activation"
  on public.team_members for update
  using (
    public.get_team_role(team_id) = 'admin' 
    or user_id = auth.uid()
  );

create policy "Team members can be removed by admin"
  on public.team_members for delete
  using (public.get_team_role(team_id) = 'admin');

-- 3. PROJECTS RLS
alter table public.projects enable row level security;

create policy "Projects viewable by team members"
  on public.projects for select
  using (public.is_team_member(team_id));

create policy "Projects insertable by admin and members"
  on public.projects for insert
  with check (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Projects updatable by admin and members"
  on public.projects for update
  using (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Projects deletable by admin"
  on public.projects for delete
  using (public.get_team_role(team_id) = 'admin');

-- 4. GOALS RLS
alter table public.goals enable row level security;

create policy "Goals viewable by team members"
  on public.goals for select
  using (public.is_team_member(team_id));

create policy "Goals insertable by admin and members"
  on public.goals for insert
  with check (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Goals updatable by admin, members, or owner"
  on public.goals for update
  using (
    public.is_team_member(team_id) 
    and (public.get_team_role(team_id) = 'admin' or owner_id = auth.uid() or public.get_team_role(team_id) = 'member')
  );

create policy "Goals deletable by admin or owner"
  on public.goals for delete
  using (
    public.is_team_member(team_id) 
    and (public.get_team_role(team_id) = 'admin' or owner_id = auth.uid())
  );

-- 5. TASKS RLS (joins projects -> team_id)
alter table public.tasks enable row level security;

create policy "Tasks viewable by team members via projects"
  on public.tasks for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = tasks.project_id
        and public.is_team_member(p.team_id)
    )
  );

create policy "Tasks insertable by admin and members"
  on public.tasks for insert
  with check (
    exists (
      select 1 from public.projects p
      where p.id = tasks.project_id
        and public.is_team_member(p.team_id)
        and public.get_team_role(p.team_id) in ('admin', 'member')
    )
  );

create policy "Tasks updatable by admin and members"
  on public.tasks for update
  using (
    exists (
      select 1 from public.projects p
      where p.id = tasks.project_id
        and public.is_team_member(p.team_id)
        and public.get_team_role(p.team_id) in ('admin', 'member')
    )
  );

create policy "Tasks deletable by admin or assignee"
  on public.tasks for delete
  using (
    exists (
      select 1 from public.projects p
      where p.id = tasks.project_id
        and public.is_team_member(p.team_id)
        and (public.get_team_role(p.team_id) = 'admin' or tasks.assignee_id = auth.uid())
    )
  );

-- 6. RESOURCES RLS
alter table public.resources enable row level security;

create policy "Resources viewable by team members"
  on public.resources for select
  using (public.is_team_member(team_id));

create policy "Resources insertable by admin and members"
  on public.resources for insert
  with check (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Resources updatable by admin and members"
  on public.resources for update
  using (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Resources deletable by admin"
  on public.resources for delete
  using (public.get_team_role(team_id) = 'admin');

-- 7. RESOURCE LINKS RLS
alter table public.resource_links enable row level security;

create policy "Resource links viewable by team members"
  on public.resource_links for select
  using (
    exists (
      select 1 from public.resources r
      where r.id = resource_links.resource_a_id
        and public.is_team_member(r.team_id)
    )
  );

create policy "Resource links insertable by admin and members"
  on public.resource_links for insert
  with check (
    exists (
      select 1 from public.resources r
      where r.id = resource_links.resource_a_id
        and public.is_team_member(r.team_id)
        and public.get_team_role(r.team_id) in ('admin', 'member')
    )
  );

create policy "Resource links deletable by admin and members"
  on public.resource_links for delete
  using (
    exists (
      select 1 from public.resources r
      where r.id = resource_links.resource_a_id
        and public.is_team_member(r.team_id)
        and public.get_team_role(r.team_id) in ('admin', 'member')
    )
  );

-- 8. MEETINGS RLS
alter table public.meetings enable row level security;

create policy "Meetings viewable by team members"
  on public.meetings for select
  using (public.is_team_member(team_id));

create policy "Meetings insertable by admin and members"
  on public.meetings for insert
  with check (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Meetings updatable by admin and members"
  on public.meetings for update
  using (
    public.is_team_member(team_id) 
    and public.get_team_role(team_id) in ('admin', 'member')
  );

create policy "Meetings deletable by admin"
  on public.meetings for delete
  using (public.get_team_role(team_id) = 'admin');

-- 9. ACTION ITEMS RLS
alter table public.action_items enable row level security;

create policy "Action items viewable by team members"
  on public.action_items for select
  using (
    exists (
      select 1 from public.meetings m
      where m.id = action_items.meeting_id
        and public.is_team_member(m.team_id)
    )
  );

create policy "Action items insertable by admin and members"
  on public.action_items for insert
  with check (
    exists (
      select 1 from public.meetings m
      where m.id = action_items.meeting_id
        and public.is_team_member(m.team_id)
        and public.get_team_role(m.team_id) in ('admin', 'member')
    )
  );

create policy "Action items updatable by admin and members"
  on public.action_items for update
  using (
    exists (
      select 1 from public.meetings m
      where m.id = action_items.meeting_id
        and public.is_team_member(m.team_id)
        and public.get_team_role(m.team_id) in ('admin', 'member')
    )
  );

create policy "Action items deletable by admin and members"
  on public.action_items for delete
  using (
    exists (
      select 1 from public.meetings m
      where m.id = action_items.meeting_id
        and public.is_team_member(m.team_id)
        and public.get_team_role(m.team_id) in ('admin', 'member')
    )
  );

-- 10. FOCUS SESSIONS RLS
alter table public.focus_sessions enable row level security;

create policy "Focus sessions viewable by team members"
  on public.focus_sessions for select
  using (
    user_id = auth.uid() 
    or exists (
      select 1 
      from public.team_members tm_me
      join public.team_members tm_other on tm_me.team_id = tm_other.team_id
      where tm_me.user_id = auth.uid() 
        and tm_other.user_id = focus_sessions.user_id
        and tm_me.status = 'active'
        and tm_other.status = 'active'
    )
  );

create policy "Focus sessions insertable by owner"
  on public.focus_sessions for insert
  with check (user_id = auth.uid());

create policy "Focus sessions updatable by owner"
  on public.focus_sessions for update
  using (user_id = auth.uid());

create policy "Focus sessions deletable by owner"
  on public.focus_sessions for delete
  using (user_id = auth.uid());

-- 11. ACTIVITY LOG RLS
alter table public.activity_log enable row level security;

create policy "Activity log viewable by team members"
  on public.activity_log for select
  using (public.is_team_member(team_id));

create policy "Activity log insertable by triggers and team members"
  on public.activity_log for insert
  with check (public.is_team_member(team_id));
