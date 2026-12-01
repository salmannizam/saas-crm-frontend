'use client';

import { BUSINESS_TYPE_OPTIONS, BusinessType } from '@/types/customization';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import api from '@/lib/api';
import { useTenantStore } from '@/stores/tenantStore';

export default function CompanyOnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('general');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);



  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const token = sessionStorage.getItem('company-onboarding-token') || '';
    if (!token) { setError('Your setup session expired. Please sign in again.'); return; }
    setSaving(true);
    setError('');
    try {
      const response = await api.post('/auth/create-first-company', { onboardingToken: token, name: name.trim(), slug: slug.trim().toLowerCase(), businessType });
      const tenantId = response.data?.data?.tenantId;
      if (!tenantId) throw new Error('Could not create company session.');
      sessionStorage.removeItem('company-onboarding-token');
      useTenantStore.getState().setActiveTenantId(tenantId);
      router.replace('/dashboard');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create the company.');
    } finally { setSaving(false); }
  };

  return <main className="flex min-h-screen items-center justify-center bg-background px-4">
    <div className="w-full max-w-md space-y-6 rounded-lg border border-border bg-card p-8">
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">Create your first company</h1>
        <p className="mt-2 text-sm text-muted-foreground">Set up the company workspace for this account.</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Company name" value={name} onChange={(event) => {
          const value = event.target.value;
          setName(value);
          setSlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
        }} required />
        <Input label="Company URL slug" value={slug} onChange={(event) => setSlug(event.target.value)} required />
        <label className="block space-y-1.5 text-sm font-medium text-foreground">Business type
          <select value={businessType} onChange={(event) => setBusinessType(event.target.value as typeof businessType)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 font-normal">
            {BUSINESS_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <span className="block font-normal text-muted-foreground">You can edit names, fields, statuses, and modules later.</span>
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" className="w-full" isLoading={saving}>Create company</Button>
      </form>
    </div>
  </main>;
}
