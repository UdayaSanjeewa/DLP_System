'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentProfile } from '@/lib/auth';

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    redirectToDashboard();
  }, []);

  const redirectToDashboard = async () => {
    try {
      console.log('Fetching profile for redirection...');
      const profile = await getCurrentProfile();

      if (!profile) {
        console.log('No profile found, redirecting to login');
        router.push('/auth/login');
        return;
      }

      console.log('Profile loaded:', profile);

      const roleRoutes: Record<string, string> = {
        worker: '/dashboard/worker',
        employer: '/dashboard/employer',
        issuer: '/dashboard/issuer',
        admin: '/dashboard/admin',
      };

      const route = roleRoutes[profile.role];
      if (route) {
        router.replace(route);
      } else {
        router.replace('/auth/login');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      router.replace('/auth/login');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
    </div>
  );
}
