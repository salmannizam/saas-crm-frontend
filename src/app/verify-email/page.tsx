'use client';
import ThemeToggle from '@/components/ThemeToggle';

import { useEffect, useState } from 'react';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useTenantStore } from '@/stores/tenantStore';

export default function VerifyEmailPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center">Verifying…</main>}><VerifyEmailStatus /></Suspense>;
}

function VerifyEmailStatus() {
  const params = useSearchParams();
  const [message, setMessage] = useState('Verifying your email…');
  useEffect(() => {
    const token = params.get('token');
    if (!token) return;
    const changingEmail = params.get('change') === '1';
    api.post(changingEmail ? '/auth/account/email/complete' : '/auth/email-verification/complete', { token })
      .then((response) => {
        setMessage(response.data?.message || 'Your email is verified.');
        if (changingEmail) {
          useAuthStore.getState().logout();
          useTenantStore.getState().setActiveTenantId(null);
        }
      })
      .catch(() => setMessage('This verification link is invalid or expired.'));
  }, [params]);
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="absolute right-4 top-4"><ThemeToggle /></div><div className="space-y-4 rounded-lg border border-border bg-card p-8 text-center"><p>{params.get('token') ? message : 'Verification link is invalid.'}</p><Link href="/login" className="text-sm text-brand underline">Continue to sign in</Link></div></main>;
}
