
/*
  # Fix RLS Circular Dependency on profiles table (v2)

  ## Problem
  The `my_profile_role` view queries `profiles` directly.
  The profiles SELECT policy uses `my_profile_role`, creating infinite recursion
  that silently causes all queries to return empty results.

  ## Fix
  1. Drop the circular policy first (removes dependency on view)
  2. Drop the circular view
  3. Create a SECURITY DEFINER function to safely get role
  4. Recreate profiles policy using the safe function
  5. Refresh get_my_role() to ensure it's SECURITY DEFINER
*/

-- Step 1: Drop the policy that depends on the circular view
DROP POLICY IF EXISTS "Elevated roles can view all profiles" ON profiles;

-- Step 2: Now drop the circular view
DROP VIEW IF EXISTS my_profile_role;

-- Step 3: Create a safe SECURITY DEFINER function to get role (bypasses RLS)
CREATE OR REPLACE FUNCTION get_my_profile_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
BEGIN
  SELECT role INTO v_role FROM profiles WHERE id = auth.uid();
  RETURN v_role;
END;
$$;

-- Step 4: Recreate profiles policy using safe function
CREATE POLICY "Elevated roles can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    get_my_profile_role() = ANY(ARRAY['employer', 'issuer', 'admin'])
  );

-- Step 5: Ensure get_my_role is also SECURITY DEFINER (already is, but refresh)
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
BEGIN
  SELECT role INTO v_role FROM profiles WHERE id = auth.uid();
  RETURN v_role;
END;
$$;

-- Step 6: Ensure projects SELECT policy uses get_my_role correctly
DROP POLICY IF EXISTS "Employers can view own projects" ON projects;

CREATE POLICY "Employers can view own projects"
  ON projects
  FOR SELECT
  TO authenticated
  USING (
    employer_id = auth.uid()
    OR get_my_role() = 'admin'
  );

-- Step 7: Ensure tasks SELECT policy uses get_my_role correctly
DROP POLICY IF EXISTS "Users can view tasks" ON tasks;

CREATE POLICY "Users can view tasks"
  ON tasks
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = tasks.project_id AND p.employer_id = auth.uid()
    ))
    OR (assigned_worker_id IN (
      SELECT id FROM worker_profiles WHERE user_id = auth.uid()
    ))
    OR get_my_role() = 'admin'
  );
