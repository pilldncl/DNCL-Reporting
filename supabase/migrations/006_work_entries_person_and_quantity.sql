-- Slip by person: associate entries with a person (workspace_people) and record quantity per task.
ALTER TABLE work_entries
  ADD COLUMN IF NOT EXISTS person_id uuid REFERENCES workspace_people(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS quantity integer DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_work_entries_person_started
  ON work_entries (person_id, started_at DESC)
  WHERE person_id IS NOT NULL;

COMMENT ON COLUMN work_entries.person_id IS 'When set, this entry is for this person (e.g. slip logged by admin). user_id is who entered it.';
COMMENT ON COLUMN work_entries.quantity IS 'How many of this task (e.g. count for the day).';
