'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import Sidebar from './Sidebar';
import Header from './Header';
import Dialog from '@/components/ui/Dialog';
import { useMe } from '@/hooks/useAuth';
import { usePublicSettings } from '@/hooks/useSettings';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [emulationActive, setEmulationActive] = useState(false);
  const router = useRouter();
  const session = useMe();
  const platformAccess = useQuery({
    queryKey: ['platform', 'me'],
    queryFn: async () => (await api.get('/platform/me')).data.data as { role: string },
    enabled: Boolean(session.data?.accountId),
    retry: false,
    staleTime: 60_000,
  });
  const pathname = usePathname();
  const workspace = usePublicSettings();
  const recoveryPage = ['/companies', '/products', '/plans', '/settings', '/profile', '/company-guide', '/admin-guide'].some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const subscriptionBlocked = workspace.data?.subscriptionAccess?.allowed === false;

  useEffect(() => {
    const sync = () => setEmulationActive(Boolean(sessionStorage.getItem('platform-emulation-token')));
    sync();
    const expired = () => { sync(); router.replace('/platform'); };
    if (sessionStorage.getItem('platform-emulation-expired')) {
      sessionStorage.removeItem('platform-emulation-expired');
      router.replace('/platform');
    }
    window.addEventListener('platform-emulation-expired', expired);
    return () => window.removeEventListener('platform-emulation-expired', expired);
  }, [router]);

  async function leaveEmulation() {
    try { await api.post('/auth/emulation/end'); } catch { /* Expired or revoked sessions are cleared locally as well. */ }
    sessionStorage.removeItem('platform-emulation-token');
    sessionStorage.removeItem('platform-emulation-tenant');
    router.replace('/platform');
  }


  useEffect(() => {
    if (session.isError) {
      const endedEmulation = sessionStorage.getItem('platform-emulation-expired');
      router.replace(endedEmulation ? '/platform' : '/login');
    }
  }, [session.isError, router]);

  useEffect(() => {
    if (platformAccess.data?.role) router.replace('/platform');
  }, [platformAccess.data?.role, router]);

  if (session.isLoading || session.isError || !session.data?.accountId || !session.data?.tenantId || !session.data?.product) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><p className="text-sm text-muted-foreground">Resolving your company session…</p></div>;
  }
  if (platformAccess.isPending || platformAccess.data?.role) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><p className="text-sm text-muted-foreground">{platformAccess.data?.role ? 'Opening platform administration…' : 'Checking your workspace…'}</p></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      {emulationActive && <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm"><span>You are emulating the company owner. Requests use that company’s permissions; mutation requests are recorded in platform audit history.</span><button type="button" onClick={leaveEmulation} className="rounded-md border border-amber-700/30 px-3 py-1.5 font-medium hover:bg-amber-500/10">End emulation</button></div>}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-card focus:p-3">Skip to content</a>
      <Dialog open={mobileOpen} onClose={() => setMobileOpen(false)} label="Workspace navigation" className="!m-0 !mr-auto !h-dvh !max-h-dvh !w-[min(18rem,90vw)] !rounded-none"><Sidebar mobile collapsed={false} onToggle={() => setMobileOpen(false)} onNavigate={() => setMobileOpen(false)} /></Dialog>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      
      <div
        className={cn(
          'flex min-h-dvh min-w-0 flex-col transition-[padding] duration-200',
          sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'
        )}
      >
        <Header onMenuOpen={() => setMobileOpen(true)} />
        
        <main id="main-content" tabIndex={-1} className="app-content mx-auto w-full min-w-0 max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8">
          {!recoveryPage && (workspace.isPending || workspace.isError || subscriptionBlocked) ? (
            <section className="rounded-xl border border-border bg-card p-6" aria-live="polite">
              <h1 className="text-xl font-semibold">{workspace.isPending ? 'Loading workspace access…' : workspace.isError ? 'Unable to load workspace access' : 'A CRM subscription is required'}</h1>
              {!workspace.isPending && <p className="mt-2 text-sm text-muted-foreground">{workspace.isError ? 'Try again to check your workspace access.' : 'Choose an eligible plan or ask your company owner to review billing. Your records remain stored.'}</p>}
              {workspace.isError ? <button className="mt-4 text-brand underline" onClick={() => void workspace.refetch()}>Try again</button> : subscriptionBlocked && <Link className="mt-4 inline-block text-brand underline" href="/plans">View eligible plans</Link>}
            </section>
          ) : children}
        </main>
      </div>
    </div>
  );
}
