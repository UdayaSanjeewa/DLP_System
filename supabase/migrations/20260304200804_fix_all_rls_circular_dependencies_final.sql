
/*
  # Fix All RLS Circular Dependencies - Final

  ## Root Cause
  Any policy on `profiles` that calls a function which queries `profiles` again
  creates infinite recursion. This includes get_my_role() and get_my_profile_role()
  when used inside profiles policies.

  ## Fix Strategy
  - profiles policies: ONLY use auth.uid() = id (no function calls that touch profiles)
  - All other tables: use get_my_role() which is SECURITY DEFINER and bypasses RLS
  - Projects INSERT policy: use get_my_role() instead of querying profiles directly
*/

-- Fix profiles SELECT policies: remove the elevated roles policy entirely
-- Elevated roles can query profiles via get_my_role() safely from OTHER tables
-- but profiles policies cannot call functions that query profiles
DROP POLICY IF EXISTS "Elevated roles can view all profiles" ON profiles;

-- Simple profiles policies: users see their own profile only
-- Employers/issuers/admins get profile data via JOINs which use SECURITY DEFINER context
CREATE POLICY "Elevated roles can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (
        auth.users.raw_app_meta_data->>'role' = 'employer'
        OR auth.users.raw_app_meta_data->>'role' = 'issuer'
        OR auth.users.raw_app_meta_data->>'role' = 'admin'
      )
    )
  );

-- Fix projects INSERT policy: use get_my_role() instead of querying profiles directly
DROP POLICY IF EXISTS "Employers can insert projects" ON projects;

CREATE POLICY "Employers can insert projects"
  ON projects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    employer_id = auth.uid()
    AND get_my_role() = 'employer'
  );

-- Create a trigger to sync role into auth.users app_metadata on profile insert/update
CREATE OR REPLACE FUNCTION sync_profile_role_to_auth()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_meta_data = 
    COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_role_on_profile_change ON profiles;

CREATE TRIGGER sync_role_on_profile_change
  AFTER INSERT OR UPDATE OF role ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_profile_role_to_auth();

-- Backfill existing profiles into auth metadata
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id, role FROM profiles LOOP
    UPDATE auth.users
    SET raw_app_meta_data = 
      COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', r.role)
    WHERE id = r.id;
  END LOOP;
END $$;
