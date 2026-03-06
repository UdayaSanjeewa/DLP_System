
/*
  # Fix tasks SELECT policy to avoid RLS chain issues

  ## Problem
  The "Users can view tasks" policy checks profiles directly via a subquery,
  which can trigger RLS on profiles and cause circular resolution failures.

  ## Change
  - Drop the old "Users can view tasks" policy
  - Recreate it using get_my_role() for the admin check, avoiding nested RLS on profiles
*/

DROP POLICY IF EXISTS "Users can view tasks" ON tasks;

CREATE POLICY "Users can view tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = tasks.project_id
        AND p.employer_id = auth.uid()
    ))
    OR (assigned_worker_id IN (
      SELECT worker_profiles.id FROM worker_profiles
      WHERE worker_profiles.user_id = auth.uid()
    ))
    OR get_my_role() = 'admin'
  );
