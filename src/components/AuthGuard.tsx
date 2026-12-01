'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useMe } from '@/hooks/useAuth';

const PUBLIC_ROUTES = new Set(['/login', '/register', '/reset-password', '/verify-email', '/onboarding/company']);
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.has(pathname) || /^\/invitations\/[a-f0-9]{64}$/i.test(pathname);
  const session = useMe({ enabled: !isPublic });
  useEffect(() => {
    if (!isPublic && session.isError) router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
  }, [isPublic, session.isError, pathname, router]);
  if (isPublic) return <>{children}</>;
  if (session.isPending || session.isError) return <div className="flex min-h-screen items-center justify-center bg-background"><p>Checking your session…</p></div>;
  return <>{children}</>;
}
