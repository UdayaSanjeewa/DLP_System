'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, Credential } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { generateCredentialHash, addToBlockchain } from '@/lib/blockchain';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { FileText, CircleCheck as CheckCircle, Circle as XCircle, Shield, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

interface CredentialWithWorker extends Credential {
  worker_profile: {
    nic: string;
    trade: string;
    profile: {
      name: string;
    };
  };
}

export default function IssuerDashboardPage() {
  const [credentials, setCredentials] = useState<CredentialWithWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    try {
      const { data, error } = await supabase
        .from('credentials')
        .select(`
          *,
          worker_profile:worker_profiles(
            nic,
            trade,
            profile:profiles(name)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error loading credentials:', error);
        return;
      }

      if (data) {
        const validCredentials = data.filter(
          (cred: any) => cred.worker_profile && cred.worker_profile.profile
        );
        setCredentials(validCredentials as unknown as CredentialWithWorker[]);
      }
    } catch (error) {
      console.error('Error loading credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (credential: CredentialWithWorker) => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      const credentialHash = generateCredentialHash({
        certificate_name: credential.certificate_name,
        issuer_name: credential.issuer_name,
        issue_date: credential.issue_date,
        worker_id: credential.worker_id,
      });

      const { error: updateError } = await supabase
        .from('credentials')
        .update({ status: 'verified' })
        .eq('id', credential.id);

      if (updateError) throw updateError;

      await addToBlockchain(credential.id, credentialHash, user.id);

      toast({
        title: 'Success',
        description: 'Credential verified and added to blockchain',
      });
      loadCredentials();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to verify credential',
        variant: 'destructive',
      });
    }
  };

  const handleReject = async (credentialId: string) => {
    try {
      const { error } = await supabase
        .from('credentials')
        .update({ status: 'rejected' })
        .eq('id', credentialId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Credential rejected',
      });
      loadCredentials();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to reject credential',
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            <CheckCircle className="h-3 w-3 mr-1" />
            Verified
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            Pending Review
          </Badge>
        );
    }
  };

  return (
    <DashboardLayout allowedRoles={['issuer', 'admin']}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Credential Verification</h2>
          <p className="text-slate-500 mt-1">Review and verify worker credentials</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        ) : credentials.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center h-64">
              <Shield className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500">No credentials to review</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {credentials.map((credential) => (
              <Card key={credential.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{credential.certificate_name}</CardTitle>
                      <CardDescription>
                        Worker: {credential.worker_profile.profile.name} ({credential.worker_profile.trade})
                      </CardDescription>
                    </div>
                    {getStatusBadge(credential.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-slate-500">Issuing Organization</p>
                        <p className="font-medium">{credential.issuer_name}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Worker NIC</p>
                        <p className="font-medium">{credential.worker_profile.nic}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Issue Date</p>
                        <p className="font-medium">{format(new Date(credential.issue_date), 'MMM dd, yyyy')}</p>
                      </div>
                      {credential.expiry_date && (
                        <div>
                          <p className="text-slate-500">Expiry Date</p>
                          <p className="font-medium">{format(new Date(credential.expiry_date), 'MMM dd, yyyy')}</p>
                        </div>
                      )}
                    </div>
                    {credential.file_url && (
                      <div className="pt-2 border-t">
                        <p className="text-slate-500 text-sm mb-2">Certificate Document</p>
                        <a
                          href={credential.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm text-slate-700 transition-colors"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          View Certificate Document
                          <ExternalLink className="h-4 w-4 ml-2" />
                        </a>
                      </div>
                    )}
                    {credential.status === 'pending' && (
                      <div className="flex space-x-3 pt-2">
                        <Button
                          size="sm"
                          onClick={() => handleVerify(credential)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Verify & Add to Blockchain
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReject(credential.id)}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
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
