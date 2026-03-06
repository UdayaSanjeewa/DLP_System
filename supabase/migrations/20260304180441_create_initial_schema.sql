/*
  # Initial Database Schema for Digital Labour Passport

  ## Tables Created
  
  1. **profiles**
     - Extends auth.users with role information
     - id (references auth.users)
     - name (text)
     - role (enum: worker, employer, issuer, admin)
     - created_at (timestamp)
  
  2. **worker_profiles**
     - Worker-specific information
     - id (uuid, primary key)
     - user_id (references profiles)
     - nic (text, unique ID number)
     - trade (text, e.g., Electrician, Mason)
     - experience (integer, years)
     - profile_photo_url (text)
     - passport_id (uuid, unique digital passport ID)
     - created_at (timestamp)
  
  3. **credentials**
     - Worker certificates and credentials
     - id (uuid, primary key)
     - worker_id (references worker_profiles)
     - certificate_name (text)
     - issuer_name (text)
     - issue_date (date)
     - expiry_date (date)
     - file_url (text)
     - status (enum: pending, verified, rejected)
     - created_at (timestamp)
  
  4. **projects**
     - Construction projects created by employers
     - id (uuid, primary key)
     - employer_id (references profiles)
     - project_name (text)
     - created_at (timestamp)
  
  5. **tasks**
     - Tasks within projects
     - id (uuid, primary key)
     - project_id (references projects)
     - task_name (text)
     - required_trade (text)
     - required_certificate (text)
     - assigned_worker_id (references worker_profiles, nullable)
     - created_at (timestamp)
  
  6. **blockchain_ledger**
     - Simulated blockchain for credential verification
     - id (uuid, primary key)
     - previous_hash (text)
     - credential_hash (text)
     - credential_id (references credentials)
     - timestamp (timestamp)
     - issuer_id (references profiles)

  ## Security
  - RLS enabled on all tables
  - Policies for role-based access control
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('worker', 'employer', 'issuer', 'admin')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create worker_profiles table
CREATE TABLE IF NOT EXISTS worker_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  nic text NOT NULL,
  trade text NOT NULL,
  experience integer NOT NULL DEFAULT 0,
  profile_photo_url text,
  passport_id uuid UNIQUE DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE worker_profiles ENABLE ROW LEVEL SECURITY;

-- Create credentials table
CREATE TABLE IF NOT EXISTS credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  certificate_name text NOT NULL,
  issuer_name text NOT NULL,
  issue_date date NOT NULL,
  expiry_date date,
  file_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  task_name text NOT NULL,
  required_trade text NOT NULL,
  required_certificate text,
  assigned_worker_id uuid REFERENCES worker_profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Create blockchain_ledger table
CREATE TABLE IF NOT EXISTS blockchain_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  previous_hash text,
  credential_hash text NOT NULL,
  credential_id uuid NOT NULL REFERENCES credentials(id) ON DELETE CASCADE,
  timestamp timestamptz DEFAULT now(),
  issuer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE
);

ALTER TABLE blockchain_ledger ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for worker_profiles
CREATE POLICY "Workers can view own profile"
  ON worker_profiles FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('employer', 'issuer', 'admin'))
  );

CREATE POLICY "Workers can insert own profile"
  ON worker_profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Workers can update own profile"
  ON worker_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for credentials
CREATE POLICY "Workers can view own credentials"
  ON credentials FOR SELECT
  TO authenticated
  USING (
    worker_id IN (SELECT id FROM worker_profiles WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('issuer', 'admin'))
  );

CREATE POLICY "Workers can insert own credentials"
  ON credentials FOR INSERT
  TO authenticated
  WITH CHECK (
    worker_id IN (SELECT id FROM worker_profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Issuers can update credentials"
  ON credentials FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('issuer', 'admin'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('issuer', 'admin'))
  );

-- RLS Policies for projects
CREATE POLICY "Employers can view own projects"
  ON projects FOR SELECT
  TO authenticated
  USING (
    employer_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Employers can insert projects"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (
    employer_id = auth.uid() AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'employer')
  );

-- RLS Policies for tasks
CREATE POLICY "Users can view tasks"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p 
      WHERE p.id = project_id AND p.employer_id = auth.uid()
    ) OR
    assigned_worker_id IN (SELECT id FROM worker_profiles WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Employers can insert tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p 
      WHERE p.id = project_id AND p.employer_id = auth.uid()
    )
  );

CREATE POLICY "Employers can update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p 
      WHERE p.id = project_id AND p.employer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p 
      WHERE p.id = project_id AND p.employer_id = auth.uid()
    )
  );

-- RLS Policies for blockchain_ledger
CREATE POLICY "Everyone can view blockchain ledger"
  ON blockchain_ledger FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Issuers can insert to blockchain"
  ON blockchain_ledger FOR INSERT
  TO authenticated
  WITH CHECK (
    issuer_id = auth.uid() AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('issuer', 'admin'))
  );