/*
  # Allow Workers to Delete Pending Credentials

  1. Changes
    - Add DELETE policy for workers to delete their own pending credentials
    - Workers can only delete credentials that are in 'pending' status
    - Verified or rejected credentials cannot be deleted
  
  2. Security
    - Only credential owner can delete
    - Only pending credentials can be deleted
    - Verified credentials remain protected
*/

-- Add DELETE policy for workers to delete their own pending credentials
CREATE POLICY "Workers can delete own pending credentials"
  ON credentials FOR DELETE
  TO authenticated
  USING (
    worker_id IN (SELECT id FROM worker_profiles WHERE user_id = auth.uid()) AND
    status = 'pending'
  );