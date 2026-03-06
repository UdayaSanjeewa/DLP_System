'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, Project, Task, WorkerProfile } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Plus, User, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';

interface TaskWithWorker extends Task {
  worker?: {
    id: string;
    nic: string;
    trade: string;
    profile: {
      name: string;
    };
  };
}

interface VerifiedWorker extends WorkerProfile {
  profile: {
    name: string;
  };
  credentials: Array<{
    certificate_name: string;
    expiry_date?: string;
    status: string;
  }>;
}

const UNASSIGNED = '__unassigned__';

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<TaskWithWorker[]>([]);
  const [workers, setWorkers] = useState<VerifiedWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskWithWorker | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    task_name: '',
    required_trade: '',
    required_certificate: '',
    assigned_worker_id: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    loadProjectData();
  }, [params.id]);

  const loadProjectData = async () => {
    try {
      const { data: projectData } = await supabase
        .from('projects')
        .select('*')
        .eq('id', params.id as string)
        .maybeSingle();

      if (!projectData) {
        router.push('/dashboard/employer');
        return;
      }

      setProject(projectData);

      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          *,
          worker:worker_profiles(
            id,
            nic,
            trade,
            profile:profiles!worker_profiles_user_id_fkey(name)
          )
        `)
        .eq('project_id', params.id as string)
        .order('created_at', { ascending: false });

      if (tasksError) console.error('Tasks error:', tasksError);
      if (tasksData) setTasks(tasksData as unknown as TaskWithWorker[]);

      const { data: workersData, error: workersError } = await supabase
        .from('worker_profiles')
        .select(`
          *,
          profile:profiles!worker_profiles_user_id_fkey(name),
          credentials(certificate_name, expiry_date, status)
        `);

      if (workersError) console.error('Workers error:', workersError);

      if (workersData) {
        const verified = workersData.filter((w: any) =>
          w.credentials && w.credentials.some((c: any) => c.status === 'verified')
        );
        setWorkers(verified as unknown as VerifiedWorker[]);
      }
    } catch (error) {
      console.error('Error loading project data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEligibleWorkers = () => {
    if (!formData.required_trade && !formData.required_certificate) {
      return workers;
    }

    return workers.filter((worker) => {
      const tradeMatch =
        !formData.required_trade ||
        worker.trade?.toLowerCase() === formData.required_trade?.toLowerCase();

      const certMatch =
        !formData.required_certificate ||
        worker.credentials.some((cert) => {
          const nameMatch =
            cert.certificate_name?.toLowerCase() === formData.required_certificate?.toLowerCase();
          const notExpired = !cert.expiry_date || new Date(cert.expiry_date) > new Date();
          return nameMatch && notExpired && cert.status === 'verified';
        });

      return tradeMatch && certMatch;
    });
  };

  const resetForm = () => {
    setFormData({
      task_name: '',
      required_trade: '',
      required_certificate: '',
      assigned_worker_id: '',
    });
    setEditingTask(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (task: TaskWithWorker) => {
    setEditingTask(task);
    setFormData({
      task_name: task.task_name,
      required_trade: task.required_trade || '',
      required_certificate: task.required_certificate || '',
      assigned_worker_id: task.assigned_worker_id || '',
    });
    setDialogOpen(true);
  };

  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingTask) {
        const { error } = await supabase
          .from('tasks')
          .update({
            task_name: formData.task_name,
            required_trade: formData.required_trade,
            required_certificate: formData.required_certificate || null,
            assigned_worker_id:
              formData.assigned_worker_id && formData.assigned_worker_id !== UNASSIGNED
                ? formData.assigned_worker_id
                : null,
          })
          .eq('id', editingTask.id);

        if (error) throw error;

        toast({ title: 'Success', description: 'Task updated successfully' });
      } else {
        const { error } = await supabase
          .from('tasks')
          .insert({
            project_id: params.id as string,
            task_name: formData.task_name,
            required_trade: formData.required_trade,
            required_certificate: formData.required_certificate || null,
            assigned_worker_id:
              formData.assigned_worker_id && formData.assigned_worker_id !== UNASSIGNED
                ? formData.assigned_worker_id
                : null,
          });

        if (error) throw error;

        toast({ title: 'Success', description: 'Task created successfully' });
      }

      setDialogOpen(false);
      resetForm();
      loadProjectData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save task',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId);
      if (error) throw error;
      toast({ title: 'Success', description: 'Task deleted successfully' });
      setDeleteConfirmId(null);
      loadProjectData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete task',
        variant: 'destructive',
      });
    }
  };

  const eligibleWorkers = getEligibleWorkers();

  return (
    <DashboardLayout allowedRoles={['employer']}>
      <div className="space-y-6">
        <div>
          <Link href="/dashboard/employer">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </Button>
          </Link>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold text-slate-900">{project?.project_name}</h2>
              <p className="text-slate-500 mt-1">Manage tasks and assign workers</p>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </div>
        </div>

        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}
        >
          <DialogContent className="max-w-2xl">
            <form onSubmit={handleSubmitTask}>
              <DialogHeader>
                <DialogTitle>{editingTask ? 'Edit Task' : 'Create New Task'}</DialogTitle>
                <DialogDescription>
                  {editingTask
                    ? 'Update task requirements and assignment'
                    : 'Define task requirements and assign to a verified worker'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="task_name">Task Name</Label>
                  <Input
                    id="task_name"
                    placeholder="e.g., Install electrical wiring"
                    value={formData.task_name}
                    onChange={(e) => setFormData({ ...formData, task_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="required_trade">Required Trade</Label>
                  <Input
                    id="required_trade"
                    placeholder="e.g., Electrician"
                    value={formData.required_trade}
                    onChange={(e) => setFormData({ ...formData, required_trade: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="required_certificate">Required Certificate (Optional)</Label>
                  <Input
                    id="required_certificate"
                    placeholder="e.g., Electrical Safety Certificate"
                    value={formData.required_certificate}
                    onChange={(e) =>
                      setFormData({ ...formData, required_certificate: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assigned_worker">Assign Worker (Optional)</Label>
                  <Select
                    value={formData.assigned_worker_id || UNASSIGNED}
                    onValueChange={(value) =>
                      setFormData({
                        ...formData,
                        assigned_worker_id: value === UNASSIGNED ? '' : value,
                      })
                    }
                  >
                    <SelectTrigger id="assigned_worker">
                      <SelectValue placeholder="Select a worker" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED}>— Unassigned —</SelectItem>
                      {eligibleWorkers.map((worker) => (
                        <SelectItem key={worker.id} value={worker.id}>
                          {worker.profile?.name ?? 'Unknown'} — {worker.trade}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500">
                    {eligibleWorkers.length} eligible worker(s) with verified credentials
                    {(formData.required_trade || formData.required_certificate) &&
                      ' matching the requirements above'}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={!!deleteConfirmId}
          onOpenChange={(open) => !open && setDeleteConfirmId(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Task</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this task? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => deleteConfirmId && handleDeleteTask(deleteConfirmId)}
              >
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="grid gap-4">
          {loading ? (
            <Card>
              <CardContent className="flex items-center justify-center h-40">
                <p className="text-slate-500">Loading tasks...</p>
              </CardContent>
            </Card>
          ) : tasks.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center h-40">
                <p className="text-slate-500">No tasks yet</p>
                <p className="text-sm text-slate-400">Add your first task to get started</p>
              </CardContent>
            </Card>
          ) : (
            tasks.map((task) => (
              <Card key={task.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{task.task_name}</CardTitle>
                      <CardDescription>
                        Required trade: {task.required_trade}
                        {task.required_certificate && ` • Certificate: ${task.required_certificate}`}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog(task)}
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                        onClick={() => setDeleteConfirmId(task.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {task.assigned_worker_id && task.worker ? (
                    <div className="flex items-center space-x-2 text-sm">
                      <User className="h-4 w-4 text-slate-500" />
                      <span className="text-slate-700">
                        Assigned to:{' '}
                        <span className="font-medium">{task.worker.profile?.name ?? 'Unknown'}</span>
                        <span className="text-slate-500 ml-1">• {task.worker.trade}</span>
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">Not assigned yet</p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
