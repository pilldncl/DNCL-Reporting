-- Idempotent: add first auth user to Default Workspace as owner (run after creating admin in Supabase Auth)
INSERT INTO workspace_members (workspace_id, user_id, role)
SELECT 'a0000000-0000-0000-0000-000000000001', u.id, 'owner'
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM workspace_members wm WHERE wm.user_id = u.id)
LIMIT 1
ON CONFLICT (workspace_id, user_id) DO NOTHING;
