'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, WorkerProfile } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, Award } from 'lucide-react';

interface WorkerWithCredentials extends WorkerProfile {
  profile: {
    name: string;
  };
  credentials: Array<{
    id: string;
    certificate_name: string;
    status: string;
    expiry_date?: string;
  }>;
}

export default function EmployerWorkersPage() {
  const [workers, setWorkers] = useState<WorkerWithCredentials[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkers();
  }, []);

  const loadWorkers = async () => {
    try {
      const { data } = await supabase
        .from('worker_profiles')
        .select(`
          *,
          profile:profiles(name),
          credentials(id, certificate_name, status, expiry_date)
        `)
        .order('created_at', { ascending: false });

      if (data) {
        const verified = data.filter((w: any) =>
          w.credentials.some((c: any) => c.status === 'verified')
        );
        setWorkers(verified as unknown as WorkerWithCredentials[]);
      }
    } catch (error) {
      console.error('Error loading workers:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout allowedRoles={['employer']}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Verified Workers</h2>
          <p className="text-slate-500 mt-1">Browse workers with verified credentials</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        ) : workers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center h-64">
              <User className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500">No verified workers yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {workers.map((worker) => {
              const verifiedCerts = worker.credentials.filter((c) => c.status === 'verified');
              const validCerts = verifiedCerts.filter((c) =>
                !c.expiry_date || new Date(c.expiry_date) > new Date()
              );

              return (
                <Card key={worker.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center">
                          <User className="h-5 w-5 mr-2 text-amber-500" />
                          {worker.profile.name}
                        </CardTitle>
                        <CardDescription>
                          {worker.trade} • {worker.experience} years experience
                        </CardDescription>
                      </div>
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                        Verified
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-slate-500">NIC</p>
                        <p className="text-sm font-medium">{worker.nic}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500 mb-1">
                          <Award className="h-3 w-3 inline mr-1" />
                          Verified Credentials ({validCerts.length})
                        </p>
                        <div className="space-y-1">
                          {validCerts.slice(0, 3).map((cert) => (
                            <p key={cert.id} className="text-xs text-slate-600">
                              • {cert.certificate_name}
                            </p>
                          ))}
                          {validCerts.length > 3 && (
                            <p className="text-xs text-slate-400">
                              +{validCerts.length - 3} more
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
