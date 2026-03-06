'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentProfile, signOut } from '@/lib/auth';
import { Profile } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { HardHat, LogOut, User, FileText, Briefcase, Shield, Settings } from 'lucide-react';
import Link from 'next/link';

interface DashboardLayoutProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

export function DashboardLayout({ children, allowedRoles }: DashboardLayoutProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await getCurrentProfile();
      if (!data) {
        router.push('/auth/login');
        return;
      }

      if (allowedRoles && !allowedRoles.includes(data.role)) {
        router.push('/dashboard');
        return;
      }

      setProfile(data);
    } catch (error) {
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  if (!profile) return null;

  const getNavItems = () => {
    switch (profile.role) {
      case 'worker':
        return [
          { href: '/dashboard/worker', icon: User, label: 'Profile' },
          { href: '/dashboard/worker/credentials', icon: FileText, label: 'Credentials' },
          { href: '/dashboard/worker/tasks', icon: Briefcase, label: 'Tasks' },
        ];
      case 'employer':
        return [
          { href: '/dashboard/employer', icon: Briefcase, label: 'Projects' },
          { href: '/dashboard/employer/workers', icon: User, label: 'Workers' },
        ];
      case 'issuer':
        return [
          { href: '/dashboard/issuer', icon: Shield, label: 'Verify Credentials' },
        ];
      case 'admin':
        return [
          { href: '/dashboard/admin', icon: Settings, label: 'Dashboard' },
          { href: '/dashboard/admin/blockchain', icon: Shield, label: 'Blockchain' },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-amber-500 rounded-lg">
                  <HardHat className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-slate-900">Digital Labour Passport</h1>
                  <p className="text-xs text-slate-500 capitalize">{profile.role} Portal</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-slate-600">{profile.name}</span>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)]">
          <nav className="p-4 space-y-2">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <div className="flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
                  <item.icon className="h-5 w-5 text-slate-600" />
                  <span className="text-sm font-medium text-slate-700">{item.label}</span>
                </div>
              </Link>
            ))}
          </nav>
        </aside>

        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
