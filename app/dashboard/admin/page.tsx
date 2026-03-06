'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, FileCheck, Briefcase, Shield } from 'lucide-react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalWorkers: 0,
    totalCredentials: 0,
    verifiedCredentials: 0,
    totalProjects: 0,
    totalTasks: 0,
    blockchainEntries: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [workers, credentials, projects, tasks, blockchain] = await Promise.all([
        supabase.from('worker_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('credentials').select('id, status', { count: 'exact' }),
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('tasks').select('id', { count: 'exact', head: true }),
        supabase.from('blockchain_ledger').select('id', { count: 'exact', head: true }),
      ]);

      const verifiedCount = credentials.data?.filter((c) => c.status === 'verified').length || 0;

      setStats({
        totalWorkers: workers.count || 0,
        totalCredentials: credentials.count || 0,
        verifiedCredentials: verifiedCount,
        totalProjects: projects.count || 0,
        totalTasks: tasks.count || 0,
        blockchainEntries: blockchain.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Workers',
      value: stats.totalWorkers,
      icon: Users,
      description: 'Registered workers in system',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Verified Credentials',
      value: stats.verifiedCredentials,
      icon: FileCheck,
      description: `${stats.totalCredentials} total credentials`,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Total Projects',
      value: stats.totalProjects,
      icon: Briefcase,
      description: `${stats.totalTasks} total tasks`,
      color: 'text-amber-600',
      bgColor: 'bg-amber-100',
    },
    {
      title: 'Blockchain Entries',
      value: stats.blockchainEntries,
      icon: Shield,
      description: 'Immutable credential records',
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
  ];

  return (
    <DashboardLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">System Dashboard</h2>
          <p className="text-slate-500 mt-1">Overview of Digital Labour Passport system</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => (
              <Card key={card.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-slate-600">
                    {card.title}
                  </CardTitle>
                  <div className={`p-2 rounded-lg ${card.bgColor}`}>
                    <card.icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900">{card.value}</div>
                  <p className="text-xs text-slate-500 mt-1">{card.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>System Information</CardTitle>
            <CardDescription>
              Academic prototype for blockchain-enabled credential management
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500">System Type</p>
                <p className="font-medium">Simulated Blockchain</p>
              </div>
              <div>
                <p className="text-slate-500">Hash Algorithm</p>
                <p className="font-medium">SHA-256</p>
              </div>
              <div>
                <p className="text-slate-500">User Roles</p>
                <p className="font-medium">Worker, Employer, Issuer, Admin</p>
              </div>
              <div>
                <p className="text-slate-500">Authentication</p>
                <p className="font-medium">Supabase Auth</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
