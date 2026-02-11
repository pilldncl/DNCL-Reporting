export const DEFAULT_WORKSPACE_ID = "a0000000-0000-0000-0000-000000000001";

export type EntryType = "meeting" | "coding" | "review" | "admin" | "support" | "other";

export interface Task {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  created_by: string | null;
  due_date: string | null;
  task_time: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkEntry {
  id: string;
  workspace_id: string;
  task_id: string | null;
  user_id: string;
  person_id: string | null;
  station_id: string | null;
  note: string;
  entry_type: EntryType;
  started_at: string;
  duration_minutes: number | null;
  quantity: number | null;
  source: "web" | "extension" | "api";
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  archived_at: string | null;
  created_at: string;
}

export interface Tag {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
}

export interface Station {
  id: string;
  workspace_id: string;
  name: string;
  sort_order: number | null;
  created_at: string;
}

export interface WorkspacePerson {
  id: string;
  workspace_id: string;
  name: string;
  email: string | null;
  user_id: string | null;
  created_at: string;
}

export interface StationAssignment {
  date: string;
  station_id: string;
  person_id: string | null;
}

export interface TaskDailyCount {
  id: string;
  task_id: string;
  date: string;
  station_id: string;
  count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskGroup {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
}

export interface TaskGroupMember {
  task_group_id: string;
  task_id: string;
  sort_order: number | null;
}
