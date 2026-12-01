'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Building2, CreditCard, LifeBuoy, Package, ScrollText, ShieldCheck } from 'lucide-react';
import api from '@/lib/api';
import PlatformLayout from '@/components/platform/PlatformLayout';

type Tenant = { id: string; name: string; slug: string; status: string; region?: string; createdAt: string };
type TenantResult = { items: Tenant[]; total: number };

const actions = [
  { title: 'Product catalog', description: 'Control which SaaS products are available to customers.', href: '/platform/products', icon: Package, label: 'Manage products' },
  { title: 'Subscription plans', description: 'Choose prices, industries, trials, included features and limits.', href: '/platform/plans', icon: Building2, label: 'Manage plans' },
  { title: 'Subscriptions and billing', description: 'Review subscription lifecycle and payment records linked to each company.', href: '/platform/subscriptions', icon: CreditCard, label: 'Review billing' },
  { title: 'Payment gateways', description: 'Set the primary and fallback route for eligible new checkouts.', href: '/platform/gateways', icon: CreditCard, label: 'Configure gateways' },
  { title: 'Security events', description: 'Review platform authentication and API mutation events.', href: '/platform/security', icon: ShieldCheck, label: 'Review security' },
];

export default function PlatformPage() {
  const [search, setSearch] = useState('');
  const [skip, setSkip] = useState(0);
  const [emulationTenant, setEmulationTenant] = useState<Tenant | null>(null);
  const [emulationReason, setEmulationReason] = useState('');
  const [emulationError, setEmulationError] = useState('');
  const [emulationBusy, setEmulationBusy] = useState(false);
  const client = useQueryClient();
  const limit = 50;
  const access = useQuery({ queryKey: ['platform', 'me'], queryFn: async () => (await api.get('/platform/me')).data.data as { role: string }, retry: false });
  const tenants = useQuery({
    queryKey: ['platform', 'tenants', search, skip],
    queryFn: async () => (await api.get('/platform/tenants', { params: { q: search, limit, skip } })).data.data as TenantResult,
  });
  const change = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => api.post(`/platform/tenants/${id}/status`, { status }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['platform', 'tenants'] }),
  });
  const isAdmin = access.data?.role === 'platform_admin';
  const rows = tenants.data?.items || [];
  const total = tenants.data?.total || 0;

  async function openEmulation(event: FormEvent) {
    event.preventDefault();
    if (!emulationTenant || !emulationReason.trim()) return;
    const tab = window.open('', '_blank');
    if (!tab) {
      setEmulationError('Allow pop-ups for this site, then try again.');
      return;
    }
    setEmulationBusy(true);
    setEmulationError('');
    try {
      const result = await api.post('/platform/emulations', { tenantId: emulationTenant.id, reason: emulationReason.trim() });
      const grant = result.data.data as { token: string; tenantId: string };
      tab.sessionStorage.setItem('platform-emulation-token', grant.token);
      tab.sessionStorage.setItem('platform-emulation-tenant', grant.tenantId);
      tab.location.replace('/dashboard');
      setEmulationTenant(null);
      setEmulationReason('');
    } catch (error) {
      tab.close();
      setEmulationError(error instanceof Error ? error.message : 'Could not start tenant emulation.');
    } finally {
      setEmulationBusy(false);
    }
  }

  return <PlatformLayout>
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-l from-brand-soft/80 via-teal-500/5 to-transparent md:block" />
        <div className="relative flex flex-col gap-5 p-5 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl"><p className="text-sm font-medium text-brand">SaaS control plane</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Platform dashboard</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Manage the product, plans, billing configuration and customer workspaces from one place. Company CRM records are handled by each company’s own workspace administrators.</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/company-guide" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium hover:bg-accent">Company guide<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link><span className="inline-flex items-center rounded-lg bg-brand-soft px-3 py-2 text-sm font-medium capitalize text-brand">{access.data?.role?.replaceAll('_', ' ') || 'Platform staff'}</span></div>
        </div>
      </section>

      <section aria-label="Platform summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-border bg-card p-5 sm:col-span-2 xl:col-span-1"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">Company workspaces</p><Building2 aria-hidden="true" className="h-5 w-5 text-brand" /></div><p className="mt-3 text-3xl font-semibold">{tenants.isLoading ? '—' : tenants.isError ? '—' : total}</p><p className="mt-1 text-xs text-muted-foreground">{search ? 'Companies matching current search' : 'Total registered companies'}</p></article>
        {actions.slice(0, 3).map(({ title, href, icon: Icon, label }) => <Link key={href} href={href} className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-brand/50 hover:bg-accent/40"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{title}</p><Icon aria-hidden="true" className="h-5 w-5 text-brand" /></div><span className="mt-4 inline-flex items-center gap-2 font-medium">{label}<ArrowUpRight aria-hidden="true" className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span></Link>)}
      </section>

      <section className="grid gap-4 lg:grid-cols-2" aria-label="Platform operations">
        {actions.slice(3).map(({ title, description, href, icon: Icon, label }) => <Link key={href} href={href} className="group flex items-start gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-brand/50 hover:bg-accent/40"><span className="rounded-lg bg-brand-soft p-2.5 text-brand"><Icon aria-hidden="true" className="h-5 w-5" /></span><span><span className="block font-semibold">{title}</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span><span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-brand">{label}<ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></span></Link>)}
        <Link href="/platform/audit-logs" className="group flex items-start gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-brand/50 hover:bg-accent/40"><span className="rounded-lg bg-brand-soft p-2.5 text-brand"><ScrollText aria-hidden="true" className="h-5 w-5" /></span><span><span className="block font-semibold">Platform audit history</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">Review platform-level changes and who performed them.</span><span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-brand">Review audit history<ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></span></Link>
        <Link href="/platform/support" className="group flex items-start gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-brand/50 hover:bg-accent/40"><span className="rounded-lg bg-brand-soft p-2.5 text-brand"><LifeBuoy aria-hidden="true" className="h-5 w-5" /></span><span><span className="block font-semibold">Customer support</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">Open support tools for platform-level customer requests.</span><span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-brand">Open support<ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></span></Link>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-lg font-semibold">Company workspaces</h2><p className="mt-1 text-sm text-muted-foreground">Search tenants, manage service availability, or open an audited tenant-admin session in a separate tab.</p></div><label className="w-full sm:max-w-sm"><span className="sr-only">Search companies</span><input aria-label="Search companies" value={search} onChange={(event) => { setSearch(event.target.value); setSkip(0); }} placeholder="Search by company name or slug" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label></div>
        {tenants.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading company workspaces…</p> : tenants.isError ? <p role="alert" className="rounded-lg bg-danger/5 p-4 text-sm text-danger">Could not load company workspaces. Try again.</p> : rows.length === 0 ? <div className="rounded-lg border border-dashed border-border p-8 text-center"><p className="font-medium">No company workspaces found</p><p className="mt-1 text-sm text-muted-foreground">New customer companies will appear here after signup.</p></div> : <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-muted/60 text-muted-foreground"><tr><th className="p-3 font-medium">Company</th><th className="p-3 font-medium">Region</th><th className="p-3 font-medium">Status</th><th className="p-3 font-medium">Created</th><th className="p-3 font-medium">Service access</th><th className="p-3 font-medium">Workspace</th></tr></thead><tbody>{rows.map((tenant) => <tr key={tenant.id} className="border-t border-border"><td className="p-3"><span className="font-medium">{tenant.name}</span><span className="block text-xs text-muted-foreground">/{tenant.slug}</span></td><td className="p-3">{tenant.region || '—'}</td><td className="p-3"><span className="rounded-full bg-muted px-2.5 py-1 text-xs capitalize">{tenant.status}</span></td><td className="p-3">{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(tenant.createdAt))}</td><td className="p-3">{isAdmin && !['archived', 'deleted'].includes(tenant.status) ? <select aria-label={`Change ${tenant.name} status`} value={tenant.status} disabled={change.isPending} onChange={(event) => change.mutate({ id: tenant.id, status: event.target.value })} className="rounded-md border border-input bg-background px-2.5 py-2 text-sm"><option value="active">Active</option><option value="suspended">Suspended</option><option value="archived">Archived</option></select> : <span className="text-xs text-muted-foreground">Read only</span>}</td><td className="p-3">{isAdmin && tenant.status === 'active' ? <button type="button" onClick={() => { setEmulationTenant(tenant); setEmulationError(''); }} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Emulate</button> : <span className="text-xs text-muted-foreground">Unavailable</span>}</td></tr>)}</tbody></table></div>}
        {emulationTenant && <form onSubmit={openEmulation} className="grid gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 sm:grid-cols-[1fr_2fr_auto]"><div><p className="text-sm font-semibold">Emulate {emulationTenant.name}</p><p className="text-xs text-muted-foreground">Tenant admin permissions · 20 minutes</p></div><label className="space-y-1 text-sm"><span>Reason for access</span><input required minLength={5} maxLength={500} value={emulationReason} onChange={(event) => setEmulationReason(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3" placeholder="Support case or verification reason" /></label><div className="flex items-end gap-2"><button type="button" onClick={() => setEmulationTenant(null)} className="rounded-md border border-border px-3 py-2 text-sm">Cancel</button><button type="submit" disabled={emulationBusy || emulationReason.trim().length < 5} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">{emulationBusy ? 'Opening…' : 'Open new tab'}</button></div>{emulationError && <p role="alert" className="text-sm text-danger sm:col-span-3">{emulationError}</p>}</form>}
        {!tenants.isLoading && !tenants.isError && total > limit && <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><p className="text-muted-foreground">Showing {skip + 1}–{Math.min(skip + rows.length, total)} of {total}</p><div className="flex gap-2"><button type="button" disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - limit))} className="rounded-md border border-border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Previous</button><button type="button" disabled={skip + limit >= total} onClick={() => setSkip(skip + limit)} className="rounded-md border border-border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">Next</button></div></div>}
      </section>
    </div>
  </PlatformLayout>;
}
