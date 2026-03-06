
/*
  # Fix get_my_role() infinite recursion

  ## Problem
  get_my_role() queries the profiles table. The profiles table has an RLS policy
  "Elevated roles can view all profiles" that calls get_my_role(). This creates
  infinite recursion: get_my_role() -> profiles RLS -> get_my_role() -> ...

  This causes employers to get no rows back when querying projects, because the
  policy evaluation stack overflows or returns null.

  ## Fix
  Redefine get_my_role() to use SET search_path and query profiles with
  SECURITY DEFINER (which it already has), but also set row_security = off
  inside the function so it bypasses RLS entirely when reading profiles.
  This is safe because the function is read-only and only returns the role
  of the currently authenticated user.
*/

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
BEGIN
  SET LOCAL row_security = off;
  SELECT role INTO v_role FROM profiles WHERE id = auth.uid();
  RETURN v_role;
END;
$$;
