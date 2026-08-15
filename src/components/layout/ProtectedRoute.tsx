import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { UserRole } from '@/features/auth/services/auth.service';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { sessionStore } from '@/lib/store/sessionStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  redirectTo?: string;
}

export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading, hasV2Session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const hasBearer = Boolean(sessionStore.getBearerToken());
    if (!isAuthenticated || !hasV2Session || !hasBearer) {
      router.push(redirectTo);
      return;
    }

    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      const dest = user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
      redirectWithPolicyCheck(router.push.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, hasV2Session, user, allowedRoles, router, redirectTo]);

  // Loading spinner
  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--bg-base)' }}
      >
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
        />
      </div>
    );
  }

  // Not authenticated or missing V2 bearer session
  if (!isAuthenticated || !hasV2Session || !sessionStore.getBearerToken()) return null;

  // Wrong role
  if (allowedRoles && user && !allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}