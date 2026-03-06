'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, Credential } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { FileText, Plus, CircleCheck as CheckCircle, Clock, Circle as XCircle, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { format } from 'date-fns';

export default function WorkerCredentialsPage() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCredential, setEditingCredential] = useState<Credential | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [credentialToDelete, setCredentialToDelete] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    certificate_name: '',
    issuer_name: '',
    issue_date: '',
    expiry_date: '',
    file_url: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      const { data: workerProfile } = await supabase
        .from('worker_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!workerProfile) {
        setHasProfile(false);
        setLoading(false);
        return;
      }

      setHasProfile(true);

      const { data } = await supabase
        .from('credentials')
        .select('*')
        .eq('worker_id', workerProfile.id)
        .order('created_at', { ascending: false });

      if (data) setCredentials(data);
    } catch (error) {
      console.error('Error loading credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await getCurrentUser();
      if (!user) return;

      const { data: workerProfile } = await supabase
        .from('worker_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!workerProfile) throw new Error('Worker profile not found');

      if (editingCredential) {
        const { error } = await supabase
          .from('credentials')
          .update({
            certificate_name: formData.certificate_name,
            issuer_name: formData.issuer_name,
            issue_date: formData.issue_date,
            expiry_date: formData.expiry_date || null,
            file_url: formData.file_url || null,
          })
          .eq('id', editingCredential.id);

        if (error) throw error;

        toast({
          title: 'Success',
          description: 'Credential updated successfully',
        });
      } else {
        const { error } = await supabase
          .from('credentials')
          .insert({
            worker_id: workerProfile.id,
            certificate_name: formData.certificate_name,
            issuer_name: formData.issuer_name,
            issue_date: formData.issue_date,
            expiry_date: formData.expiry_date || null,
            file_url: formData.file_url || null,
          });

        if (error) throw error;

        toast({
          title: 'Success',
          description: 'Credential submitted for verification',
        });
      }

      setDialogOpen(false);
      setEditingCredential(null);
      setFormData({
        certificate_name: '',
        issuer_name: '',
        issue_date: '',
        expiry_date: '',
        file_url: '',
      });
      loadCredentials();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit credential',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (credential: Credential) => {
    setEditingCredential(credential);
    setFormData({
      certificate_name: credential.certificate_name,
      issuer_name: credential.issuer_name,
      issue_date: credential.issue_date,
      expiry_date: credential.expiry_date || '',
      file_url: credential.file_url || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!credentialToDelete) return;

    try {
      const { error } = await supabase
        .from('credentials')
        .delete()
        .eq('id', credentialToDelete);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Credential deleted successfully',
      });
      loadCredentials();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete credential',
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setCredentialToDelete(null);
    }
  };

  const openDeleteDialog = (credentialId: string) => {
    setCredentialToDelete(credentialId);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingCredential(null);
      setFormData({
        certificate_name: '',
        issuer_name: '',
        issue_date: '',
        expiry_date: '',
        file_url: '',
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
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <DashboardLayout allowedRoles={['worker']}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Credentials</h2>
            <p className="text-slate-500 mt-1">Manage your certificates and qualifications</p>
          </div>
          {hasProfile && (
            <Dialog open={dialogOpen} onOpenChange={handleDialogClose}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Credential
                </Button>
              </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingCredential ? 'Edit Credential' : 'Add New Credential'}</DialogTitle>
                  <DialogDescription>
                    {editingCredential ? 'Update your certificate details' : 'Submit a certificate for verification'}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="certificate_name">Certificate Name</Label>
                    <Input
                      id="certificate_name"
                      placeholder="e.g., Electrical Safety Certificate"
                      value={formData.certificate_name}
                      onChange={(e) => setFormData({ ...formData, certificate_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="issuer_name">Issuing Organization</Label>
                    <Input
                      id="issuer_name"
                      placeholder="e.g., National Training Institute"
                      value={formData.issuer_name}
                      onChange={(e) => setFormData({ ...formData, issuer_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="issue_date">Issue Date</Label>
                    <Input
                      id="issue_date"
                      type="date"
                      value={formData.issue_date}
                      onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expiry_date">Expiry Date (Optional)</Label>
                    <Input
                      id="expiry_date"
                      type="date"
                      value={formData.expiry_date}
                      onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="file_url">Certificate Document URL</Label>
                    <Input
                      id="file_url"
                      type="url"
                      placeholder="https://example.com/certificate.pdf"
                      value={formData.file_url}
                      onChange={(e) => setFormData({ ...formData, file_url: e.target.value })}
                    />
                    <p className="text-xs text-slate-500">
                      Paste a link to your certificate document (e.g., Google Drive, Dropbox)
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={loading}>
                    {loading ? (editingCredential ? 'Updating...' : 'Submitting...') : (editingCredential ? 'Update' : 'Submit')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        ) : !hasProfile ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center h-64">
              <FileText className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500 font-medium">Complete Your Profile First</p>
              <p className="text-sm text-slate-400 mt-2 text-center">
                You need to complete your worker profile before adding credentials.
              </p>
              <Button className="mt-4" onClick={() => window.location.href = '/dashboard/worker'}>
                Go to Profile
              </Button>
            </CardContent>
          </Card>
        ) : credentials.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center h-64">
              <FileText className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500">No credentials yet</p>
              <p className="text-sm text-slate-400">Add your first certificate to get started</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {credentials.map((credential) => (
              <Card key={credential.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{credential.certificate_name}</CardTitle>
                      <CardDescription>{credential.issuer_name}</CardDescription>
                    </div>
                    {getStatusBadge(credential.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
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
                      <div>
                        <p className="text-slate-500 text-sm mb-1">Document</p>
                        <a
                          href={credential.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-amber-600 hover:text-amber-700 inline-flex items-center"
                        >
                          <FileText className="h-3 w-3 mr-1" />
                          View Certificate
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </div>
                    )}
                    {credential.status === 'pending' && (
                      <div className="flex space-x-2 pt-3 border-t">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(credential)}
                        >
                          <Pencil className="h-3 w-3 mr-2" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => openDeleteDialog(credential.id)}
                        >
                          <Trash2 className="h-3 w-3 mr-2" />
                          Delete
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Credential</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this credential? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
