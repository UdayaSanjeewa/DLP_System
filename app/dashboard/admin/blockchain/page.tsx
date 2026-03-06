'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, BlockchainLedger } from '@/lib/supabase';
import { verifyBlockchainIntegrity } from '@/lib/blockchain';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Shield, CircleCheck as CheckCircle, CircleAlert as AlertCircle, Hash } from 'lucide-react';
import { format } from 'date-fns';

interface BlockWithDetails extends BlockchainLedger {
  credential: {
    certificate_name: string;
    worker_profile: {
      nic: string;
      profile: {
        name: string;
      };
    };
  };
  issuer: {
    name: string;
  };
}

export default function BlockchainLedgerPage() {
  const [blocks, setBlocks] = useState<BlockWithDetails[]>([]);
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadBlockchain();
  }, []);

  const loadBlockchain = async () => {
    try {
      const { data } = await supabase
        .from('blockchain_ledger')
        .select(`
          *,
          credential:credentials(
            certificate_name,
            worker_profile:worker_profiles(
              nic,
              profile:profiles(name)
            )
          ),
          issuer:profiles(name)
        `)
        .order('timestamp', { ascending: false });

      if (data) setBlocks(data as unknown as BlockWithDetails[]);

      const valid = await verifyBlockchainIntegrity();
      setIsValid(valid);
    } catch (error) {
      console.error('Error loading blockchain:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyIntegrity = async () => {
    try {
      const valid = await verifyBlockchainIntegrity();
      setIsValid(valid);

      toast({
        title: valid ? 'Blockchain Valid' : 'Blockchain Compromised',
        description: valid
          ? 'All blocks are properly linked and intact'
          : 'Blockchain integrity check failed',
        variant: valid ? 'default' : 'destructive',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to verify blockchain',
        variant: 'destructive',
      });
    }
  };

  return (
    <DashboardLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Blockchain Ledger</h2>
            <p className="text-slate-500 mt-1">Immutable record of verified credentials</p>
          </div>
          <Button onClick={handleVerifyIntegrity}>
            <Shield className="h-4 w-4 mr-2" />
            Verify Integrity
          </Button>
        </div>

        {isValid !== null && (
          <Card className={isValid ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
            <CardContent className="flex items-center py-4">
              {isValid ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
                  <div>
                    <p className="font-medium text-green-900">Blockchain Integrity Verified</p>
                    <p className="text-sm text-green-700">All blocks are properly linked</p>
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
                  <div>
                    <p className="font-medium text-red-900">Blockchain Integrity Compromised</p>
                    <p className="text-sm text-red-700">Chain verification failed</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        ) : blocks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center h-64">
              <Shield className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500">No blockchain entries yet</p>
              <p className="text-sm text-slate-400">
                Entries will appear when credentials are verified
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {blocks.map((block, index) => (
              <Card key={block.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg flex items-center">
                        <Hash className="h-5 w-5 mr-2 text-amber-500" />
                        Block #{blocks.length - index}
                      </CardTitle>
                      <CardDescription>
                        {format(new Date(block.timestamp), 'MMM dd, yyyy HH:mm:ss')}
                      </CardDescription>
                    </div>
                    <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                      <Shield className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-500">Credential</p>
                      <p className="font-medium">{block.credential.certificate_name}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Worker</p>
                      <p className="font-medium">
                        {block.credential.worker_profile.profile.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Worker NIC</p>
                      <p className="font-medium">{block.credential.worker_profile.nic}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Verified By</p>
                      <p className="font-medium">{block.issuer.name}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="p-3 bg-slate-50 rounded-lg font-mono break-all">
                      <p className="text-slate-500 mb-1">Credential Hash:</p>
                      <p className="text-slate-900">{block.credential_hash}</p>
                    </div>
                    {block.previous_hash && (
                      <div className="p-3 bg-slate-50 rounded-lg font-mono break-all">
                        <p className="text-slate-500 mb-1">Previous Hash:</p>
                        <p className="text-slate-900">{block.previous_hash}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
