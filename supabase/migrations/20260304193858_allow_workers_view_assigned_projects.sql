
/*
  # Allow workers to view projects they are assigned to

  ## Problem
  Workers could not see project names on their Tasks page because the RLS policy
  on the `projects` table only allowed employers and admins to SELECT rows.
  When the tasks query joined to projects, the join returned null for workers.

  ## Change
  - Add a SELECT policy on `projects` that allows authenticated workers to read
    project rows where they have at least one task assigned to their worker profile.

  ## Security
  - Workers can only see projects they are actively assigned to via a task.
  - No other project data is exposed.
*/

CREATE POLICY "Workers can view projects they are assigned to"
  ON projects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM tasks t
      JOIN worker_profiles wp ON wp.id = t.assigned_worker_id
      WHERE t.project_id = projects.id
        AND wp.user_id = auth.uid()
    )
  );
