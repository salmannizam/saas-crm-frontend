'use client';

import { useAuthStore } from '@/stores/authStore';
import { useLogout } from '@/hooks/useAuth';
import GlobalSearch from '../search/GlobalSearch';
import { LogOut, User, Menu } from 'lucide-react';
import Link from 'next/link';
import ThemeToggle from '../ThemeToggle';
import Button from '../ui/Button';
import NotificationDropdown from '../notifications/NotificationDropdown';
import { useTenants } from '@/hooks/useTenants';
import { useTenantStore } from '@/stores/tenantStore';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import api from '@/lib/api';
import { useState } from 'react';

interface HeaderProps {
  onMenuOpen: () => void;
}

export default function Header({ onMenuOpen }: HeaderProps) {
  const { user } = useAuthStore();
  const { mutate: logout, isPending } = useLogout();
  const { data: companies = [] } = useTenants();
  const activeTenantId = useTenantStore((state) => state.activeTenantId);
  const setActiveTenantId = useTenantStore((state) => state.setActiveTenantId);
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const section = (pathname.split('/')[1] || 'Workspace').replace(/-/g, ' ');
  const [switching, setSwitching] = useState(false);
  const activeCompany = companies.find((company) => company.id === activeTenantId);
  const [switchError, setSwitchError] = useState('');

  useEffect(() => {
    if (!activeTenantId && companies.length) {
      setActiveTenantId(companies.find((company) => company.status === 'active')?.id || companies[0].id);
    }
  }, [activeTenantId, companies, setActiveTenantId]);

  const switchCompany = async (tenantId: string) => {
    if (!tenantId || tenantId === activeTenantId) return;
    setSwitchError(''); setSwitching(true);
    try {
      const response = await api.post('/auth/switch-tenant', { tenantId });
      const next = response.data?.data;
      if (next?.userId) {
        useAuthStore.getState().setUser({
          id: next.userId, _id: next.userId, accountId: next.accountId, tenantId: next.tenantId,
          membershipId: next.membershipId, product: 'crm', products: next.products,
          email: next.email, firstName: next.firstName, lastName: next.lastName,
          roleId: next.roleId || '', roleName: next.roleName || '', permissions: next.permissions || [],
          canViewHierarchy: false, isSuperAdmin: false,
        });
      }
      setActiveTenantId(tenantId);
      queryClient.clear();
      router.push('/dashboard');
    } catch {
      setSwitchError('Unable to switch company. Your membership may have changed.');
    } finally { setSwitching(false); }
  };

  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-x-2 gap-y-2 border-b border-border bg-card px-4 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2"><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={onMenuOpen}><Menu className="h-5 w-5" /></Button>
        <p className="truncate text-sm font-semibold capitalize text-card-foreground sm:text-base">{section}</p>
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-3 lg:order-3">
        <GlobalSearch />
        <NotificationDropdown />
        <ThemeToggle />

        {user && (
          <div className="flex items-center gap-1 sm:gap-3">
            <div className="hidden items-center gap-2 md:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                <User className="h-4 w-4" />
              </div>
              <div className="text-sm">
                <Link href="/account" className="font-medium text-card-foreground hover:underline">
                  {user.firstName} {user.lastName}
                </Link>
                <p className="text-xs text-muted-foreground">Account settings</p>
              </div>
            </div>

            <Button
              variant="ghost"
              aria-label="Sign out"
              size="sm"
              onClick={() => logout()}
              isLoading={isPending}
            >
              <LogOut className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">Logout</span>
            </Button>
          </div>
        )}
      </div>
        <div className="order-last flex w-full min-w-0 items-center gap-2 border-t border-border/60 pt-2 lg:order-2 lg:ml-4 lg:w-auto lg:border-0 lg:pt-0">
          <label htmlFor="active-company" className="text-xs text-muted-foreground">Company</label>
          <select
            id="active-company"
            disabled={switching}
            value={activeCompany?.id || ''}
            onChange={(event) => switchCompany(event.target.value)}
            className="h-9 min-w-0 flex-1 lg:max-w-48 rounded-md border border-input bg-background px-2 text-sm text-foreground"
          >
            {!companies.length && <option value="">No companies</option>}
            {companies.map((company) => <option key={company.id} value={company.id} disabled={company.status !== 'active'}>{company.name}{company.status !== 'active' ? ` (${company.status})` : ''}</option>)}
          </select>
          <Link href="/companies" className="text-xs text-brand underline">Manage</Link>
        </div>
        {switchError && <span role="alert" className="text-xs text-danger">{switchError}</span>}
    </header>
  );
}
