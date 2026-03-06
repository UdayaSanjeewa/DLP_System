
/*
  # Fix get_my_role() to bypass RLS without SET LOCAL

  ## Problem
  The STABLE function cannot use SET LOCAL. We need SECURITY DEFINER + direct
  table access. In PostgreSQL, a SECURITY DEFINER function runs as the function
  owner (postgres superuser in Supabase), which bypasses RLS automatically.
  The original SQL version should already bypass RLS, but it was declared STABLE
  and the planner may cache or inline it incorrectly.

  ## Fix
  Rewrite as a VOLATILE SECURITY DEFINER plpgsql function. VOLATILE prevents
  inlining, and SECURITY DEFINER means it runs as the owner (bypassing RLS).
*/

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE plpgsql
VOLATILE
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
