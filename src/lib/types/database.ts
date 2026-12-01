// src/lib/types/database.ts

export type UserRole = 'admin' | 'member' | 'client_viewer';
export type MemberStatus = 'pending' | 'active';
export type ProjectStatus = 'lead' | 'proposal' | 'active' | 'delivered';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type ActionItemStatus = 'pending' | 'completed';
export type ResourceType = 'document' | 'link' | 'guide' | 'asset' | 'template';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string | null;
  email: string;
  role: UserRole;
  status: MemberStatus;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface Project {
  id: string;
  team_id: string;
  name: string;
  status: ProjectStatus;
  client_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  team_id: string;
  title: string;
  owner_id: string | null;
  parent_goal_id: string | null;
  target_date: string | null;
  progress: number;
  created_at: string;
  updated_at: string;
  owner?: Profile;
  sub_goals?: Goal[];
}

export interface Task {
  id: string;
  project_id: string;
  goal_id: string | null;
  title: string;
  description: string;
  assignee_id: string | null;
  status: TaskStatus;
  deadline: string | null;
  expected_outcome: string;
  feedback_criteria: string;
  actual_hours: number;
  position: number;
  created_at: string;
  updated_at: string;
  assignee?: Profile;
  project?: Project;
}

export interface Resource {
  id: string;
  team_id: string;
  title: string;
  url: string | null;
  content: string;
  tags: string[];
  type: ResourceType;
  created_at: string;
  updated_at: string;
}

export interface ResourceLink {
  id: string;
  resource_a_id: string;
  resource_b_id: string;
  created_at: string;
}

export interface MeetingBlock {
  id: string;
  type: 'text' | 'bullet' | 'heading';
  content: string;
}

export interface Meeting {
  id: string;
  team_id: string;
  title: string;
  date: string;
  attendees: string[];
  notes: MeetingBlock[];
  created_at: string;
  updated_at: string;
}

export interface ActionItem {
  id: string;
  meeting_id: string;
  task_id: string | null;
  description: string;
  status: ActionItemStatus;
  created_at: string;
  updated_at: string;
}

export interface FocusSession {
  id: string;
  user_id: string;
  task_id: string | null;
  duration_seconds: number;
  started_at: string;
  task?: Task;
  user?: Profile;
}

export interface ActivityLog {
  id: string;
  team_id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, any>;
  created_at: string;
  user?: Profile;
}
