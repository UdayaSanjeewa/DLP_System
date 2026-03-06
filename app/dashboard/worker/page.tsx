'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { supabase, WorkerProfile } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { User, Briefcase, Calendar, IdCard } from 'lucide-react';

export default function WorkerProfilePage() {
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    nic: '',
    trade: '',
    experience: 0,
  });
  const { toast } = useToast();

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      const { data } = await supabase
        .from('worker_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (data) {
        setProfile(data);
        setFormData({
          nic: data.nic,
          trade: data.trade,
          experience: data.experience,
        });
      } else {
        setEditing(true);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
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

      if (profile) {
        const { error } = await supabase
          .from('worker_profiles')
          .update({
            nic: formData.nic,
            trade: formData.trade,
            experience: formData.experience,
          })
          .eq('id', profile.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('worker_profiles')
          .insert({
            user_id: user.id,
            nic: formData.nic,
            trade: formData.trade,
            experience: formData.experience,
          });

        if (error) throw error;
      }

      toast({
        title: 'Success',
        description: 'Profile updated successfully',
      });
      setEditing(false);
      loadProfile();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update profile',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && !profile) {
    return (
      <DashboardLayout allowedRoles={['worker']}>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout allowedRoles={['worker']}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Worker Profile</h2>
          <p className="text-slate-500 mt-1">Manage your digital labour passport</p>
        </div>

        {editing ? (
          <Card>
            <CardHeader>
              <CardTitle>Edit Profile</CardTitle>
              <CardDescription>Update your worker information</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nic">NIC / ID Number</Label>
                  <Input
                    id="nic"
                    value={formData.nic}
                    onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="trade">Trade Category</Label>
                  <Input
                    id="trade"
                    placeholder="e.g., Electrician, Mason, Plumber"
                    value={formData.trade}
                    onChange={(e) => setFormData({ ...formData, trade: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="experience">Years of Experience</Label>
                  <Input
                    id="experience"
                    type="number"
                    min="0"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="flex space-x-3">
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Saving...' : 'Save Profile'}
                  </Button>
                  {profile && (
                    <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <IdCard className="h-5 w-5 mr-2 text-amber-500" />
                  Passport Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-500">Passport ID</p>
                  <p className="font-mono text-sm">{profile?.passport_id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">NIC / ID Number</p>
                  <p className="font-medium">{profile?.nic}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Briefcase className="h-5 w-5 mr-2 text-amber-500" />
                  Professional Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-500">Trade Category</p>
                  <p className="font-medium">{profile?.trade}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Experience</p>
                  <p className="font-medium">{profile?.experience} years</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {!editing && profile && (
          <Button onClick={() => setEditing(true)}>
            Edit Profile
          </Button>
        )}
      </div>
    </DashboardLayout>
  );
}
