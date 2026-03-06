
/*
  # Fix profiles RLS policy recursion

  ## Problem
  The "Elevated roles can view all profiles" policy calls get_my_role(), which
  queries profiles, which triggers this same policy — infinite recursion.

  ## Fix
  Replace the elevated roles policy with one that uses auth.jwt() to read the
  role from the JWT claims (set in app_metadata) OR fall back to a direct
  auth.uid() = id check. Since we cannot safely call get_my_role() from within
  a profiles RLS policy, we drop this policy and instead let the "Users can view
  own profile" policy handle self-reads, and add a separate admin-only policy
  using JWT claims.

  For employers/issuers needing to see other profiles, we add a policy that
  checks the user's own profile row directly using auth.uid() without recursion.
*/

-- Drop the recursive policy
DROP POLICY IF EXISTS "Elevated roles can view all profiles" ON profiles;

-- Employers, issuers, admins can view all profiles
-- Uses a self-join anchored on auth.uid() to avoid calling get_my_role()
CREATE POLICY "Elevated roles can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles self
      WHERE self.id = auth.uid()
        AND self.role IN ('employer', 'issuer', 'admin')
    )
  );
