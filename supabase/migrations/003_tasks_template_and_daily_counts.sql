-- Phase 2: Task templates (no status), stations, station assignments, task_daily_counts, task_groups
-- (a) Alter tasks: drop index and columns; add task_time; keep created_by
DROP INDEX IF EXISTS idx_tasks_workspace_status;

ALTER TABLE tasks
  DROP COLUMN IF EXISTS status,
  DROP COLUMN IF EXISTS priority,
  DROP COLUMN IF EXISTS assignee_id;

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_time text;

-- (b) Stations and station_assignments
CREATE TABLE stations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_stations_workspace ON stations (workspace_id);

ALTER TABLE stations ENABLE ROW LEVEL SECURITY;

CREATE POLICY stations_select ON stations
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY stations_insert ON stations
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY stations_update ON stations
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY stations_delete ON stations
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

CREATE TABLE station_assignments (
  date date NOT NULL,
  station_id uuid NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (date, station_id)
);

CREATE INDEX idx_station_assignments_station_date ON station_assignments (station_id, date);
CREATE INDEX idx_station_assignments_user_date ON station_assignments (user_id, date);

ALTER TABLE station_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY station_assignments_select ON station_assignments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM stations s WHERE s.id = station_id AND is_workspace_member(s.workspace_id, auth.uid()))
  );
CREATE POLICY station_assignments_insert ON station_assignments
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM stations s WHERE s.id = station_id AND is_workspace_member(s.workspace_id, auth.uid()))
  );
CREATE POLICY station_assignments_update ON station_assignments
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM stations s WHERE s.id = station_id AND is_workspace_member(s.workspace_id, auth.uid()))
  );
CREATE POLICY station_assignments_delete ON station_assignments
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM stations s WHERE s.id = station_id AND is_workspace_member(s.workspace_id, auth.uid()))
  );

-- (c) task_daily_counts
CREATE TABLE task_daily_counts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  date date NOT NULL,
  station_id uuid NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  count integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, date, station_id)
);

CREATE INDEX idx_task_daily_counts_task_date ON task_daily_counts (task_id, date);
CREATE INDEX idx_task_daily_counts_station_date ON task_daily_counts (station_id, date);

ALTER TABLE task_daily_counts ENABLE ROW LEVEL SECURITY;

CREATE POLICY task_daily_counts_select ON task_daily_counts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );
CREATE POLICY task_daily_counts_insert ON task_daily_counts
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );
CREATE POLICY task_daily_counts_update ON task_daily_counts
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );
CREATE POLICY task_daily_counts_delete ON task_daily_counts
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );

-- (d) task_groups and task_group_members
CREATE TABLE task_groups (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_groups_workspace ON task_groups (workspace_id);

ALTER TABLE task_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY task_groups_select ON task_groups
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY task_groups_insert ON task_groups
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY task_groups_update ON task_groups
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY task_groups_delete ON task_groups
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

CREATE TABLE task_group_members (
  task_group_id uuid NOT NULL REFERENCES task_groups(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  sort_order integer,
  PRIMARY KEY (task_group_id, task_id)
);

CREATE INDEX idx_task_group_members_group ON task_group_members (task_group_id);
CREATE INDEX idx_task_group_members_task ON task_group_members (task_id);

ALTER TABLE task_group_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY task_group_members_select ON task_group_members
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM task_groups tg WHERE tg.id = task_group_id AND is_workspace_member(tg.workspace_id, auth.uid()))
  );
CREATE POLICY task_group_members_insert ON task_group_members
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM task_groups tg WHERE tg.id = task_group_id AND is_workspace_member(tg.workspace_id, auth.uid()))
  );
CREATE POLICY task_group_members_update ON task_group_members
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM task_groups tg WHERE tg.id = task_group_id AND is_workspace_member(tg.workspace_id, auth.uid()))
  );
CREATE POLICY task_group_members_delete ON task_group_members
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM task_groups tg WHERE tg.id = task_group_id AND is_workspace_member(tg.workspace_id, auth.uid()))
  );
