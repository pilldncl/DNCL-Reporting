-- Allow admin to add "people" without auth accounts. Station assignments use person_id (workspace_people) instead of user_id.

-- (1) Workspace-scoped people (name required; optional email; optional link to auth user when they have an account)
CREATE TABLE workspace_people (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_workspace_people_workspace ON workspace_people (workspace_id);

-- One linked auth user per workspace (multiple people without accounts allowed)
CREATE UNIQUE INDEX idx_workspace_people_workspace_user ON workspace_people (workspace_id, user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE workspace_people ENABLE ROW LEVEL SECURITY;

CREATE POLICY workspace_people_select ON workspace_people
  FOR SELECT USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY workspace_people_insert ON workspace_people
  FOR INSERT WITH CHECK (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY workspace_people_update ON workspace_people
  FOR UPDATE USING (is_workspace_member(workspace_id, auth.uid()));
CREATE POLICY workspace_people_delete ON workspace_people
  FOR DELETE USING (is_workspace_member(workspace_id, auth.uid()));

-- (2) Backfill workspace_people from existing workspace_members (so current assignments keep working after we switch)
INSERT INTO workspace_people (workspace_id, user_id, name)
SELECT wm.workspace_id, wm.user_id,
  COALESCE((SELECT u.email FROM auth.users u WHERE u.id = wm.user_id), 'User ' || LEFT(wm.user_id::text, 8))
FROM workspace_members wm
WHERE NOT EXISTS (
  SELECT 1 FROM workspace_people wp WHERE wp.workspace_id = wm.workspace_id AND wp.user_id = wm.user_id
);

-- (3) station_assignments: add person_id, backfill, drop user_id
ALTER TABLE station_assignments ADD COLUMN person_id uuid REFERENCES workspace_people(id) ON DELETE SET NULL;

UPDATE station_assignments sa
SET person_id = (
  SELECT wp.id FROM workspace_people wp
  JOIN stations st ON st.id = sa.station_id AND st.workspace_id = wp.workspace_id
  WHERE wp.user_id = sa.user_id
  LIMIT 1
);

ALTER TABLE station_assignments DROP COLUMN user_id;
DROP INDEX IF EXISTS idx_station_assignments_user_date;
CREATE INDEX idx_station_assignments_person_date ON station_assignments (person_id, date);

-- person_id nullable = "no one assigned" for that station/date
COMMENT ON COLUMN station_assignments.person_id IS 'Who is at this station on this date; null = unassigned. Person may have no auth account (workspace_people.user_id null).';
