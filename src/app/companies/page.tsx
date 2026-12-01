'use client';

import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import { useTenants } from '@/hooks/useTenants';
import { useTenantStore } from '@/stores/tenantStore';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export default function CompaniesPage() {
  const { data: companies = [], isLoading, error } = useTenants();
  const setActive = useTenantStore((state) => state.setActiveTenantId);
  const accountId = useAuthStore((state) => state.user?.accountId);
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();
  const queryClient = useQueryClient();

  const openBilling = async (tenantId: string) => {
    try {
      const response = await api.post('/auth/switch-tenant', { tenantId });
      const next = response.data?.data;
      if (next?.userId) setUser({
        id: next.userId, _id: next.userId, accountId: next.accountId, tenantId: next.tenantId,
        membershipId: next.membershipId, product: 'crm', products: next.products,
        email: next.email, firstName: next.firstName, lastName: next.lastName, roleId: next.roleId || '',
        roleName: next.roleName || '', permissions: next.permissions || [], canViewHierarchy: false, isSuperAdmin: false,
      });
      setActive(tenantId);
      queryClient.clear();
      router.push(`/companies/${tenantId}/billing`);
    } catch {
      // The current session remains in its current company if switching fails.
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Your companies</h2>
            <p className="mt-1 text-sm text-muted-foreground">Create and manage your company workspaces.</p>
          </div>
          <Link href="/companies/new"><Button>Create company</Button></Link>
        </div>

        {isLoading && <p className="text-sm text-muted-foreground">Loading companies…</p>}
        {error && <p role="alert" className="text-sm text-danger">Could not load companies. Please try again.</p>}
        {!isLoading && !error && companies.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-10 text-center">
            <h3 className="font-semibold text-foreground">No company yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">Set up a company workspace to get started.</p>
            <Link href="/companies/new" className="mt-4 inline-block"><Button>Create your company</Button></Link>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {companies.map((company) => (
            <article key={company.id} className="space-y-4 rounded-lg border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-card-foreground">{company.name}</h3>
                  <p className="text-sm text-muted-foreground">/{company.slug}</p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs capitalize text-muted-foreground">{company.status}</span>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => setActive(company.id)} disabled={company.status !== 'active'}>
                  {company.status === 'active' ? 'Open company' : 'Unavailable'}
                </Button>
                {company.ownerAccountId === accountId && <Link href={`/companies/${company.id}/settings`}><Button size="sm" variant="outline">Settings</Button></Link>}
                {company.ownerAccountId === accountId && <Button size="sm" variant="outline" onClick={() => openBilling(company.id)}>Billing</Button>}
                <Link href={`/companies/${company.id}/members`}><Button size="sm" variant="outline">Members</Button></Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
