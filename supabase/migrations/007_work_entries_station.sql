-- Associate work entries (e.g. slip by person) with a station.
ALTER TABLE work_entries
  ADD COLUMN IF NOT EXISTS station_id uuid REFERENCES stations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_work_entries_station_started
  ON work_entries (station_id, started_at DESC)
  WHERE station_id IS NOT NULL;

COMMENT ON COLUMN work_entries.station_id IS 'Station where this work was done (e.g. for slip by person).';
