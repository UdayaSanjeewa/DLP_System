import { createHash } from 'crypto';
import { supabase } from './supabase';

export function generateCredentialHash(credentialData: {
  certificate_name: string;
  issuer_name: string;
  issue_date: string;
  worker_id: string;
}): string {
  const dataString = JSON.stringify(credentialData);
  return createHash('sha256').update(dataString).digest('hex');
}

export async function addToBlockchain(
  credentialId: string,
  credentialHash: string,
  issuerId: string
) {
  const { data: lastBlock } = await supabase
    .from('blockchain_ledger')
    .select('credential_hash')
    .order('timestamp', { ascending: false })
    .limit(1)
    .maybeSingle();

  const previousHash = lastBlock?.credential_hash || '0';

  const { data, error } = await supabase
    .from('blockchain_ledger')
    .insert({
      previous_hash: previousHash,
      credential_hash: credentialHash,
      credential_id: credentialId,
      issuer_id: issuerId,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function verifyBlockchainIntegrity() {
  const { data: blocks } = await supabase
    .from('blockchain_ledger')
    .select('*')
    .order('timestamp', { ascending: true });

  if (!blocks || blocks.length === 0) return true;

  for (let i = 1; i < blocks.length; i++) {
    if (blocks[i].previous_hash !== blocks[i - 1].credential_hash) {
      return false;
    }
  }

  return true;
}
