
/*
  # Replace auth.users references in policies with get_my_role()

  auth.users cannot be queried inside RLS policies directly.
  Use get_my_role() (SECURITY DEFINER) for role checks instead.
*/

-- Fix projects policies
DROP POLICY IF EXISTS "Admins can view all projects" ON projects;

CREATE POLICY "Admins can view all projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (get_my_role() = 'admin');

-- Fix tasks policies
DROP POLICY IF EXISTS "Admins can view all tasks" ON tasks;

CREATE POLICY "Admins can view all tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (get_my_role() = 'admin');

-- Fix profiles elevated policy
DROP POLICY IF EXISTS "Elevated roles can view all profiles" ON profiles;

CREATE POLICY "Elevated roles can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR get_my_profile_role() = ANY(ARRAY['employer', 'issuer', 'admin'])
  );
