/*
  # Add DELETE policy for tasks

  ## Problem
  There was no DELETE policy on the tasks table, so employers could not delete tasks.

  ## Fix
  - Add DELETE policy allowing employers to delete tasks belonging to their own projects
*/

CREATE POLICY "Employers can delete tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = tasks.project_id AND p.employer_id = auth.uid()
    )
  );
