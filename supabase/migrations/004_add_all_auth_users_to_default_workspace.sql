-- Ensure all existing auth users are members of the default workspace.
-- Fixes RLS "new row violates row-level security policy" when the logged-in
-- user was not the first one seeded by 002_seed_admin.sql.
INSERT INTO workspace_members (workspace_id, user_id, role)
SELECT 'a0000000-0000-0000-0000-000000000001', u.id, 'owner'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM workspace_members wm
  WHERE wm.workspace_id = 'a0000000-0000-0000-0000-000000000001' AND wm.user_id = u.id
)
ON CONFLICT (workspace_id, user_id) DO NOTHING;
