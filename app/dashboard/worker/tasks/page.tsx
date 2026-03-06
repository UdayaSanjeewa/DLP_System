'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, Task } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Briefcase } from 'lucide-react';

interface TaskWithProject extends Task {
  project: {
    project_name: string;
  };
}

export default function WorkerTasksPage() {
  const [tasks, setTasks] = useState<TaskWithProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      const { data: workerProfile } = await supabase
        .from('worker_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!workerProfile) return;

      const { data } = await supabase
        .from('tasks')
        .select('*, project:projects(project_name)')
        .eq('assigned_worker_id', workerProfile.id)
        .order('created_at', { ascending: false });

      if (data) setTasks(data as TaskWithProject[]);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout allowedRoles={['worker']}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Assigned Tasks</h2>
          <p className="text-slate-500 mt-1">View your current work assignments</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        ) : tasks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center h-64">
              <Briefcase className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500">No tasks assigned yet</p>
              <p className="text-sm text-slate-400">Tasks will appear here when employers assign them to you</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tasks.map((task) => (
              <Card key={task.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{task.task_name}</CardTitle>
                      <CardDescription>{task.project?.project_name ?? 'Unknown Project'}</CardDescription>
                    </div>
                    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                      Active
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-500">Required Trade</p>
                      <p className="font-medium">{task.required_trade}</p>
                    </div>
                    {task.required_certificate && (
                      <div>
                        <p className="text-slate-500">Required Certificate</p>
                        <p className="font-medium">{task.required_certificate}</p>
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
