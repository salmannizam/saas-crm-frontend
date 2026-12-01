'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useTenant, useTenantAction, useUpdateTenant } from '@/hooks/useTenants';

export default function CompanySettingsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: company, isLoading, error } = useTenant(id);
  const update = useUpdateTenant(id);
  const action = useTenantAction(id);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const name = draft.name ?? company?.name ?? '';
  const slug = draft.slug ?? company?.slug ?? '';
  const region = draft.region ?? company?.region ?? '';
  const timezone = draft.timezone ?? company?.settings?.timezone ?? 'UTC';
  const currency = draft.currency ?? company?.settings?.currency ?? 'USD';
  const change = (key: string, value: string) => setDraft(current => ({ ...current, [key]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (update.isPending) return;
    try {
      await update.mutateAsync({ name, slug, region, settings: { timezone, currency } });
    } catch {
      // Mutation error is rendered in the form.
    }
  };

  if (isLoading) return <DashboardLayout><p className="text-sm text-muted-foreground">Loading company…</p></DashboardLayout>;
  if (error || !company) return <DashboardLayout><p role="alert" className="text-sm text-danger">Company unavailable or you do not have access.</p></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <Link href="/companies" className="text-sm text-brand underline">Your companies</Link>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">{company.name} settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">Company status: <span className="capitalize">{company.status}</span></p>
        </div>

        <form onSubmit={save} className="space-y-4 rounded-lg border border-border bg-card p-6">
          <Input label="Company name" value={name} onChange={(event) => change('name', event.target.value)} required minLength={2} />
          <Input label="Company URL" value={slug} onChange={(event) => change('slug', event.target.value.toLowerCase())} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
          <Input label="Region" value={region} onChange={(event) => change('region', event.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Timezone" value={timezone} onChange={(event) => change('timezone', event.target.value)} required />
            <Input label="Currency" value={currency} onChange={(event) => change('currency', event.target.value.toUpperCase())} required maxLength={3} />
          </div>
          {update.error && <p role="alert" className="text-sm text-danger">Could not save company settings.</p>}
          {update.isSuccess && <p role="status" className="text-sm text-success">Settings saved.</p>}
          <Button type="submit" isLoading={update.isPending}>Save changes</Button>
        </form>

        <section className="space-y-3 rounded-lg border border-border bg-card p-6">
          <h3 className="font-semibold text-card-foreground">Company lifecycle</h3>
          <p className="text-sm text-muted-foreground">Suspending blocks access in later tenant-aware sessions. Archived and deleted companies are hidden from the company list. Delete is a recoverable data-preserving marker.</p>
          {company.status === 'active' && <Button variant="outline" onClick={() => action.mutate('suspend')}>Suspend company</Button>}
          {company.status === 'suspended' && <Button variant="outline" onClick={() => action.mutate('reactivate')}>Reactivate company</Button>}
          {company.status !== 'archived' && company.status !== 'deleted' && <Button variant="outline" onClick={() => { if (confirm('Archive this company?')) action.mutate('archive'); }}>Archive company</Button>}
          {company.status !== 'deleted' && <Button variant="destructive" onClick={() => { if (confirm('Mark this company deleted? Its data will be retained.')) action.mutate('delete'); }}>Delete company</Button>}
          {action.error && <p role="alert" className="text-sm text-danger">Could not update company status.</p>}
        </section>
      </div>
    </DashboardLayout>
  );
}
