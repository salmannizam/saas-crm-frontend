'use client';

import { BUSINESS_TYPE_OPTIONS, BusinessType } from '@/types/customization';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useCreateTenant } from '@/hooks/useTenants';
import { useTenantStore } from '@/stores/tenantStore';

export default function NewCompanyPage() {
  const router = useRouter();
  const createCompany = useCreateTenant();
  const setActive = useTenantStore((state) => state.setActiveTenantId);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [region, setRegion] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('general');
  const [slugEdited, setSlugEdited] = useState(false);

  const onNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) setSlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const company = await createCompany.mutateAsync({ name, slug, region: region || undefined, businessType });
      setActive(company.id);
      router.push('/companies');
    } catch {
      // Mutation error is rendered below.
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Create a company</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your account will be the initial company owner.</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-lg border border-border bg-card p-6">
          <Input label="Company name" value={name} onChange={(event) => onNameChange(event.target.value)} required minLength={2} maxLength={120} />
          <div>
            <Input label="Company URL" value={slug} onChange={(event) => { setSlugEdited(true); setSlug(event.target.value.toLowerCase()); }} required maxLength={48} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            <p className="mt-1 text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens.</p>
          </div>
          <Input label="Region (optional)" value={region} onChange={(event) => setRegion(event.target.value)} maxLength={80} />
          <label className="block space-y-1.5 text-sm font-medium">Business type<select value={businessType} onChange={(event) => setBusinessType(event.target.value as typeof businessType)} className="h-10 w-full rounded-md border border-input bg-background px-3 font-normal">{BUSINESS_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
          {createCompany.error && <p role="alert" className="text-sm text-danger">{createCompany.error instanceof Error ? createCompany.error.message : 'Could not create company.'}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Link href="/companies"><Button type="button" variant="outline">Cancel</Button></Link>
            <Button type="submit" isLoading={createCompany.isPending}>Create company</Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
