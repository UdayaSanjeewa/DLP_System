/*
  # Fix profiles RLS policy to allow issuers to view worker profiles

  ## Changes
  1. Drop existing restrictive SELECT policy on profiles table
  2. Create new SELECT policy that allows:
     - Users to view their own profile
     - Issuers, employers, and admins to view all profiles
  
  ## Security Notes
  - This is necessary for issuers to see worker names when viewing credentials
  - Employers need to see worker profiles when assigning tasks
  - Maintains data security by requiring authentication and role checks
*/

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- Create new policy that allows role-based access
CREATE POLICY "Users can view profiles based on role"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('issuer', 'employer', 'admin')
    )
  );
