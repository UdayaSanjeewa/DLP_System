
/*
  # Remove ALL cross-table references between projects and tasks

  ## Problem
  PostgreSQL evaluates ALL policies on a table when that table is accessed.
  If projects policy A queries tasks, and tasks policy B queries projects,
  then accessing either table causes infinite recursion - even if A and B
  don't directly reference each other.

  ## Fix
  - projects policies: NEVER reference tasks table
  - tasks policies: store project's employer_id directly on task (denormalized),
    OR use a SECURITY DEFINER function that bypasses RLS for the cross-table check
  
  ## Approach
  Use SECURITY DEFINER functions for all cross-table checks to bypass RLS.
*/

-- Drop all cross-referencing policies
DROP POLICY IF EXISTS "Workers can view assigned projects" ON projects;
DROP POLICY IF EXISTS "Employers can view project tasks" ON tasks;
DROP POLICY IF EXISTS "Workers can view assigned tasks" ON tasks;
DROP POLICY IF EXISTS "Admins can view all tasks" ON tasks;

-- SECURITY DEFINER function: check if current user is employer of a project (bypasses RLS)
CREATE OR REPLACE FUNCTION is_project_employer(p_project_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM projects WHERE id = p_project_id AND employer_id = auth.uid()
  );
END;
$$;

-- SECURITY DEFINER function: check if worker is assigned to a project (bypasses RLS)
CREATE OR REPLACE FUNCTION worker_assigned_to_project(p_project_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM tasks t
    INNER JOIN worker_profiles wp ON wp.id = t.assigned_worker_id
    WHERE t.project_id = p_project_id AND wp.user_id = auth.uid()
  );
END;
$$;

-- Recreate projects SELECT policies (no cross-table references)
DROP POLICY IF EXISTS "Admins can view all projects" ON projects;

CREATE POLICY "Workers can view assigned projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (worker_assigned_to_project(id));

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

-- Recreate tasks SELECT policies (no direct projects table reference)
CREATE POLICY "Employers can view project tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (is_project_employer(project_id));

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
