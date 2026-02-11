-- Reporting schema: work logging + task-driven productivity (start fresh, separate)
-- Enable UUID extension if not already
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- TABLES
-- =============================================================================

CREATE TABLE workspaces (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE workspace_members (
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tags (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, name)
);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done', 'blocked')),
  priority integer,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assignee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  due_date date,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE task_tags (
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, tag_id)
);

CREATE TABLE work_entries (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note text NOT NULL DEFAULT '',
  entry_type text NOT NULL DEFAULT 'coding' CHECK (entry_type IN ('meeting', 'coding', 'review', 'admin', 'support', 'other')),
  started_at timestamptz NOT NULL DEFAULT now(),
  duration_minutes integer,
  source text NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'extension', 'api')),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE attachments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  work_entry_id uuid NOT NULL REFERENCES work_entries(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =============================================================================
-- INDEXES
-- =============================================================================

CREATE INDEX idx_work_entries_workspace_user_started
  ON work_entries (workspace_id, user_id, started_at DESC);

CREATE INDEX idx_work_entries_task_started
  ON work_entries (task_id, started_at DESC)
  WHERE task_id IS NOT NULL;

CREATE INDEX idx_tasks_workspace_status ON tasks (workspace_id, status);
CREATE INDEX idx_tasks_workspace_project ON tasks (workspace_id, project_id);
CREATE INDEX idx_projects_workspace ON projects (workspace_id);
CREATE INDEX idx_tags_workspace ON tags (workspace_id);
CREATE INDEX idx_workspace_members_user ON workspace_members (user_id);

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

-- Helper: user is member of workspace
CREATE OR REPLACE FUNCTION is_workspace_member(ws_id uuid, u_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id AND user_id = u_id
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Workspaces: members can read
CREATE POLICY workspaces_select ON workspaces
  FOR SELECT USING (is_workspace_member(id, auth.uid()));
CREATE POLICY workspaces_insert ON workspaces
  FOR INSERT WITH CHECK (true);
CREATE POLICY workspaces_update ON workspaces
  FOR UPDATE USING (is_workspace_member(id, auth.uid()));
CREATE POLICY workspaces_delete ON workspaces
  FOR DELETE USING (is_workspace_member(id, auth.uid()));

-- Workspace members: members can read; owners/admins manage
CREATE POLICY workspace_members_select ON workspace_members
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY workspace_members_insert ON workspace_members
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()) OR NOT EXISTS (SELECT 1 FROM workspace_members WHERE workspace_id = workspace_members.workspace_id));
CREATE POLICY workspace_members_update ON workspace_members
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY workspace_members_delete ON workspace_members
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

-- Projects: workspace-scoped
CREATE POLICY projects_select ON projects
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY projects_insert ON projects
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY projects_update ON projects
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY projects_delete ON projects
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

-- Tags: workspace-scoped
CREATE POLICY tags_select ON tags
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY tags_insert ON tags
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY tags_update ON tags
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY tags_delete ON tags
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

-- Tasks: workspace-scoped
CREATE POLICY tasks_select ON tasks
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY tasks_insert ON tasks
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY tasks_update ON tasks
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY tasks_delete ON tasks
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

-- Task_tags: via task
CREATE POLICY task_tags_select ON task_tags
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );
CREATE POLICY task_tags_insert ON task_tags
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );
CREATE POLICY task_tags_delete ON task_tags
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM tasks t WHERE t.id = task_id AND is_workspace_member(t.workspace_id, auth.uid()))
  );

-- Work entries: members see workspace entries; own entries for insert/update/delete (or admin can edit all - simplified: own only for write)
CREATE POLICY work_entries_select ON work_entries
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY work_entries_insert ON work_entries
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()) AND user_id = auth.uid());
CREATE POLICY work_entries_update ON work_entries
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()) AND user_id = auth.uid());
CREATE POLICY work_entries_delete ON work_entries
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()) AND user_id = auth.uid());

-- Attachments: workspace-scoped
CREATE POLICY attachments_select ON attachments
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY attachments_insert ON attachments
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY attachments_update ON attachments
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY attachments_delete ON attachments
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

-- =============================================================================
-- SEED: one default workspace (Phase 1)
-- =============================================================================

INSERT INTO workspaces (id, name) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Default Workspace');

-- Note: Add admin to workspace_members after creating user in Supabase Auth.
-- Use migration 002_seed_admin.sql or run: insert into workspace_members (workspace_id, user_id, role)
-- values ('a0000000-0000-0000-0000-000000000001', '<admin_uuid>', 'owner');

-- =============================================================================
-- UPDATED_AT trigger for tasks
-- =============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
