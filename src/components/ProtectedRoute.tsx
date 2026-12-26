// components/ProtectedRoute.tsx
'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const role = user?.role.toUpperCase();
  const isScholarshipApplicant = role === 'SCHOLARSHIP_APPLICANT';
  const isEmployee = role === 'EMPLOYEE';
  const hasRoleAccess =
    (!isScholarshipApplicant && !isEmployee) ||
    (isScholarshipApplicant &&
      (pathname === '/dashboard' ||
        pathname === '/training-course/dashboard' ||
        pathname === '/training-course/scholarships')) ||
    (isEmployee &&
      (pathname === '/dashboard' ||
        pathname.startsWith('/employee/') ||
        pathname === '/user-profile'));
  const roleHome = '/dashboard';

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    } else if (!isLoading && isAuthenticated && !hasRoleAccess) {
      router.replace(roleHome);
    }
  }, [hasRoleAccess, isAuthenticated, isLoading, roleHome, router]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Kalo belum login, return null (bakal redirect)
  if (!isAuthenticated || !hasRoleAccess) {
    return null;
  }

  // Kalo udah login, render children
  return <>{children}</>;
}