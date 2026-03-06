/*
  # Fix profiles SELECT RLS infinite recursion

  ## Problem
  The previous SELECT policy on the profiles table used an EXISTS subquery
  that queried the profiles table itself, causing infinite recursion when
  any user tried to read their profile (including during login redirect).

  ## Fix
  Replace the recursive policy with two separate policies:
  1. Users can always read their own profile row (needed for login redirect)
  2. Users with elevated roles (issuer, employer, admin) can view all profiles
     - Role is read from a security-definer function to avoid recursion

  ## Changes
  - Drop the recursive "Users can view profiles based on role" policy
  - Create "Users can view own profile" policy (simple uid check)
  - Create a SECURITY DEFINER function get_my_role() to safely fetch caller's role
  - Create "Elevated roles can view all profiles" policy using the safe function
*/

-- Drop the broken recursive policy
DROP POLICY IF EXISTS "Users can view profiles based on role" ON profiles;

-- Create a security definer function to get the current user's role
-- This bypasses RLS so there's no recursion
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;

-- Policy 1: every authenticated user can read their own profile row
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Policy 2: issuers, employers, and admins can view all profiles
CREATE POLICY "Elevated roles can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (get_my_role() IN ('issuer', 'employer', 'admin'));
