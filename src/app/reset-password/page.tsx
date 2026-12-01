'use client';
import ThemeToggle from '@/components/ThemeToggle';

import { FormEvent, useState } from 'react';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useAuthStore } from '@/stores/authStore';
import { useTenantStore } from '@/stores/tenantStore';

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center">Loading…</main>}><ResetPasswordForm /></Suspense>;
}

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await api.post('/auth/password-reset/complete', { token: params.get('token'), password });
      setMessage('Password updated. You can sign in now.');
      useAuthStore.getState().logout();
      useTenantStore.getState().setActiveTenantId(null);
      setTimeout(() => router.push('/login'), 1200);
    } catch { setError('This reset link is invalid or expired. Request a new one.'); }
    finally { setSaving(false); }
  };
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="absolute right-4 top-4"><ThemeToggle /></div><form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-lg border border-border bg-card p-8"><h1 className="text-2xl font-semibold">Reset password</h1><Input label="New password" type="password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} />{message && <p className="text-sm text-success">{message}</p>}{error && <p role="alert" className="text-sm text-danger">{error}</p>}<Button className="w-full" isLoading={saving}>Update password</Button><Link className="block text-center text-sm text-brand underline" href="/login">Back to sign in</Link></form></main>;
}
