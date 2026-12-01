-- 003_activity_triggers.sql
-- Postgres triggers to log activity automatically on tasks, goals, and resources

-- 1. TASK ACTIVITY TRIGGER
create or replace function public.log_task_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_team_id uuid;
  v_action text;
  v_details jsonb;
begin
  select team_id into v_team_id
  from public.projects
  where id = NEW.project_id;

  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object(
      'title', NEW.title,
      'status', NEW.status,
      'project_id', NEW.project_id
    );
  elsif (TG_OP = 'UPDATE') then
    if (OLD.status <> NEW.status) then
      v_action := 'status_changed';
      v_details := jsonb_build_object(
        'title', NEW.title,
        'from', OLD.status,
        'to', NEW.status
      );
    else
      v_action := 'updated';
      v_details := jsonb_build_object(
        'title', NEW.title,
        'status', NEW.status
      );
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
create trigger trg_task_activity
after insert or update on public.tasks
for each row execute function public.log_task_activity();

-- 2. GOAL ACTIVITY TRIGGER
create or replace function public.log_goal_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_details jsonb;
begin
  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object(
      'title', NEW.title,
      'progress', NEW.progress
    );
  elsif (TG_OP = 'UPDATE') then
    if (OLD.progress <> NEW.progress) then
      v_action := 'progress_updated';
      v_details := jsonb_build_object(
        'title', NEW.title,
        'from', OLD.progress,
        'to', NEW.progress
      );
    else
      v_action := 'updated';
      v_details := jsonb_build_object(
        'title', NEW.title,
        'progress', NEW.progress
      );
    end if;
  end if;

  insert into public.activity_log (team_id, user_id, action, entity_type, entity_id, details)
  values (NEW.team_id, coalesce(auth.uid(), NEW.owner_id), v_action, 'goal', NEW.id, v_details);

  return NEW;
end;
$$;

drop trigger if exists trg_goal_activity on public.goals;
create trigger trg_goal_activity
after insert or update on public.goals
for each row execute function public.log_goal_activity();

-- 3. RESOURCE ACTIVITY TRIGGER
create or replace function public.log_resource_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_details jsonb;
begin
  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object(
      'title', NEW.title,
      'type', NEW.type
    );
  elsif (TG_OP = 'UPDATE') then
    v_action := 'updated';
    v_details := jsonb_build_object(
      'title', NEW.title,
      'type', NEW.type
    );
  end if;

  insert into public.activity_log (team_id, user_id, action, entity_type, entity_id, details)
  values (NEW.team_id, auth.uid(), v_action, 'resource', NEW.id, v_details);

  return NEW;
end;
$$;

drop trigger if exists trg_resource_activity on public.resources;
create trigger trg_resource_activity
after insert or update on public.resources
for each row execute function public.log_resource_activity();
