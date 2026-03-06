
/*
  # Fix employer projects SELECT policy

  ## Problem
  The existing "Employers can view own projects" policy does a correlated subquery
  into the `profiles` table to verify the user's role. This can conflict with the
  RLS policies on `profiles` (which themselves call `get_my_role()`), potentially
  causing recursion or returning no rows.

  ## Change
  - Drop the old "Employers can view own projects" policy.
  - Recreate it using `get_my_role()` (the same stable security-definer function
    already used by other policies) so there is no nested RLS resolution on
    `profiles` during a projects query.

  ## Security
  - Employers can only see projects where they are the employer_id.
  - Admins can see all projects.
  - No other users are affected by this policy.
*/

DROP POLICY IF EXISTS "Employers can view own projects" ON projects;

CREATE POLICY "Employers can view own projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (
    employer_id = auth.uid()
    OR get_my_role() = 'admin'
  );
