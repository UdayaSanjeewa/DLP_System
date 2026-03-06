
/*
  # Fix profiles elevated roles policy - use JWT to avoid recursion

  ## Problem
  Any policy on profiles that queries profiles (even via get_my_role() or a
  self-join) causes infinite recursion. We need a way to check the user's role
  without reading the profiles table inside a profiles RLS policy.

  ## Fix
  Use auth.jwt() -> 'user_metadata' ->> 'role' to read the role from the JWT
  token directly. This requires that the role is stored in user_metadata when
  users register.

  However, since user_metadata may not always have the role, we use a SECURITY
  DEFINER view as a safe intermediary to read profiles without triggering RLS.
*/

-- Drop the self-join recursive policy
DROP POLICY IF EXISTS "Elevated roles can view all profiles" ON profiles;

-- Create a security definer view that reads profiles without RLS
CREATE OR REPLACE VIEW public.my_profile_role
WITH (security_invoker = false)
AS
  SELECT role FROM public.profiles WHERE id = auth.uid();

-- Grant access to authenticated users
GRANT SELECT ON public.my_profile_role TO authenticated;

-- Recreate the policy using the view (no recursion since view bypasses RLS)
CREATE POLICY "Elevated roles can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM my_profile_role) IN ('employer', 'issuer', 'admin')
  );
