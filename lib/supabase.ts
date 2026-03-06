import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables');
  throw new Error('Missing Supabase environment variables. Please check your .env file.');
}

console.log('Supabase URL configured:', supabaseUrl);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export type UserRole = 'worker' | 'employer' | 'issuer' | 'admin';

export interface Profile {
  id: string;
  name: string;
  role: UserRole;
  created_at: string;
}

export interface WorkerProfile {
  id: string;
  user_id: string;
  nic: string;
  trade: string;
  experience: number;
  profile_photo_url?: string;
  passport_id: string;
  created_at: string;
}

export interface Credential {
  id: string;
  worker_id: string;
  certificate_name: string;
  issuer_name: string;
  issue_date: string;
  expiry_date?: string;
  file_url?: string;
  status: 'pending' | 'verified' | 'rejected';
  created_at: string;
}

export interface Project {
  id: string;
  employer_id: string;
  project_name: string;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  task_name: string;
  required_trade: string;
  required_certificate?: string;
  assigned_worker_id?: string;
  created_at: string;
}

export interface BlockchainLedger {
  id: string;
  previous_hash?: string;
  credential_hash: string;
  credential_id: string;
  timestamp: string;
  issuer_id: string;
}
