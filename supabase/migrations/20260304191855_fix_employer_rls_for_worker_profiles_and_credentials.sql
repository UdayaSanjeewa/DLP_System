/*
  # Fix employer visibility of worker profiles and credentials

  ## Problem
  1. The credentials SELECT policy only allows issuers and admins — employers were excluded,
     so the joined credentials always came back empty for employer users.
  2. The worker_profiles and credentials SELECT policies use recursive subqueries on the
     profiles table which can cause issues after the profiles RLS fix.

  ## Fix
  - Replace recursive subquery patterns with the get_my_role() security-definer function
  - Add 'employer' to the credentials SELECT policy so employers can see verified credentials
  - Keep all existing worker self-access intact

  ## Affected Tables
  - credentials (SELECT policy)
  - worker_profiles (SELECT policy)
*/

-- Fix credentials SELECT: drop old policy and recreate with employer included
DROP POLICY IF EXISTS "Workers can view own credentials" ON credentials;

CREATE POLICY "Workers can view own credentials"
  ON credentials FOR SELECT
  TO authenticated
  USING (
    worker_id IN (
      SELECT id FROM worker_profiles WHERE user_id = auth.uid()
    )
    OR get_my_role() IN ('issuer', 'employer', 'admin')
  );

-- Fix worker_profiles SELECT: replace recursive subquery with get_my_role()
DROP POLICY IF EXISTS "Workers can view own profile" ON worker_profiles;

CREATE POLICY "Workers can view own profile"
  ON worker_profiles FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR get_my_role() IN ('employer', 'issuer', 'admin')
  );

-- Fix credentials UPDATE policy (also uses recursive profiles subquery)
DROP POLICY IF EXISTS "Issuers can update credentials" ON credentials;

CREATE POLICY "Issuers can update credentials"
  ON credentials FOR UPDATE
  TO authenticated
  USING (get_my_role() IN ('issuer', 'admin'))
  WITH CHECK (get_my_role() IN ('issuer', 'admin'));
