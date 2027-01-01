// components/ProtectedRoute.tsx
'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user, hasPermission } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const role = user?.role.toUpperCase();
  let hasRoleAccess = true;

  if (!role) {
    hasRoleAccess = false;
  } else if (role === 'ADMIN') {
    hasRoleAccess = true;
  } else if (pathname === '/dashboard') {
    hasRoleAccess = true;
  } else if (pathname.startsWith('/bizdev')) {
    hasRoleAccess = hasPermission('bizdev.view', 'bizdev.manage');
  } else if (pathname.startsWith('/finance')) {
    hasRoleAccess = hasPermission('finance.view', 'finance.manage');
  } else if (pathname.startsWith('/operation')) {
    hasRoleAccess = hasPermission('operation.view', 'operation.manage');
  } else if (pathname.startsWith('/human-resources')) {
    hasRoleAccess = hasPermission('hr.view', 'hr.manage', 'users.approve');
  } else if (pathname.startsWith('/training-course')) {
    hasRoleAccess =
      pathname === '/training-course/scholarships'
        ? hasPermission('training.view')
        : hasPermission('training.view', 'training.manage', 'training.interview');
  } else if (pathname.startsWith('/employee') || pathname === '/user-profile') {
    hasRoleAccess = hasPermission('employee.self');
  }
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