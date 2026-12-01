'use client';

import { BUSINESS_TYPE_OPTIONS, BusinessType } from '@/types/customization';
import ThemeToggle from '@/components/ThemeToggle';

import { FormEvent, useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import api, { getApiError } from '@/lib/api';

export default function RegisterPage() { return <Suspense fallback={<p>Loading registration…</p>}><RegistrationForm /></Suspense>; }
function RegistrationForm() {
  const params = useSearchParams();
  const candidate = params.get('invite') || '';
  const invitationToken = /^[a-f0-9]{64}$/i.test(candidate) ? candidate : '';
  const returnTo = invitationToken ? `/invitations/${invitationToken}` : '/login';
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companySlug, setCompanySlug] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('general');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = invitationToken;
    if (!token) return;
    api.get(`/invitations/${token}`).then((response) => {
      setEmail(response.data.data.email || '');
    }).catch(() => setError('This invitation could not be loaded.'));
  }, [invitationToken]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, string> = { email, firstName, password };
      if (invitationToken) payload.invitationToken = invitationToken;
      else {
        payload.companyName = companyName.trim();
        payload.companySlug = companySlug.trim().toLowerCase();
        payload.businessType = businessType;
      }
      await api.post('/auth/register', payload);
      router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`);
    } catch (reason) {
      setError(getApiError(reason, 'Could not create your account.').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-8">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use one account to join companies across products.</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input label="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
          <Input label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required readOnly={returnTo.startsWith('/invitations/')} />
          <Input label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={72} />
          {!invitationToken && <>
            <Input label="Company name" value={companyName} onChange={(event) => {
              const value = event.target.value;
              setCompanyName(value);
              setCompanySlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
            }} required />
            <Input label="Company URL slug" value={companySlug} onChange={(event) => setCompanySlug(event.target.value)} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" />
            <label htmlFor="business-type" className="block space-y-1.5 text-sm font-medium text-card-foreground">
              <span>Business type</span>
              <select id="business-type" value={businessType} onChange={(event) => setBusinessType(event.target.value as typeof businessType)} disabled={saving} aria-describedby="business-type-help" className="h-10 w-full rounded-md border border-input bg-background px-3 font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                {BUSINESS_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <p id="business-type-help" className="text-xs text-muted-foreground">Start with an editable preset. You can change labels, fields, and workflows in company settings. Clinic and Hospital Administration cover scheduling and follow-ups, not clinical records. Call Center CRM supports enquiry assignment and callbacks, without telephony or dialers.</p>
          </>}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" isLoading={saving}>Create account</Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">Already have an account? <Link href={`/login?returnTo=${encodeURIComponent(returnTo)}`} className="text-brand underline">Sign in</Link></p>
      </div>
    </main>
  );
}
