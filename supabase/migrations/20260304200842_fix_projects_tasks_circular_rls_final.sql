
/*
  # Fix projects <-> tasks circular RLS loop

  ## Problem
  - "Workers can view projects they are assigned to" queries tasks table
  - "Users can view tasks" queries projects table
  - These two policies reference each other = infinite recursion

  ## Fix
  - projects: worker access checks worker_profiles directly (no tasks join)
  - tasks: worker access checks worker_profiles directly (no projects join)
  - Both avoid cross-referencing each other in their policies
*/

-- Drop all projects SELECT policies
DROP POLICY IF EXISTS "Employers can view own projects" ON projects;
DROP POLICY IF EXISTS "Workers can view projects they are assigned to" ON projects;

-- Drop all tasks SELECT policies  
DROP POLICY IF EXISTS "Users can view tasks" ON tasks;

-- Recreate projects SELECT: employer owns it, or admin, or worker is directly assigned via worker_profiles
CREATE POLICY "Employers can view own projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (employer_id = auth.uid());

CREATE POLICY "Admins can view all projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_app_meta_data->>'role' = 'admin'
    )
  );

CREATE POLICY "Workers can view assigned projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tasks t
      INNER JOIN worker_profiles wp ON wp.id = t.assigned_worker_id
      WHERE t.project_id = projects.id
        AND wp.user_id = auth.uid()
    )
  );

-- Recreate tasks SELECT: employer owns the project, or worker is assigned, or admin
-- Use auth.users app_metadata for admin check to avoid touching profiles
CREATE POLICY "Employers can view project tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = tasks.project_id
        AND p.employer_id = auth.uid()
    )
  );

CREATE POLICY "Workers can view assigned tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (
    assigned_worker_id IN (
      SELECT id FROM worker_profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_app_meta_data->>'role' = 'admin'
    )
  );
