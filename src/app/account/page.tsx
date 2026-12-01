'use client';

import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuthStore } from '@/stores/authStore';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useState } from 'react';
import { useCatalogProducts } from '@/hooks/useCatalog';

export default function AccountPage() {
  const user = useAuthStore((state) => state.user);
  const { data: products = [] } = useCatalogProducts();
  const [newEmail, setNewEmail] = useState('');
  const changeEmail = useMutation({ mutationFn: async (email: string) => (await api.post('/auth/account/email', { email })).data });
  const revokeSessions = useMutation({ mutationFn: async () => (await api.delete('/auth/sessions')).data });
  const verifyEmail = useMutation({ mutationFn: async () => (await api.post('/auth/email-verification')).data });

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Account</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your sign-in identity is shared across products. CRM profile and access stay with this product.
          </p>
        </div>

        <section className="space-y-4 rounded-lg border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-card-foreground">Shared sign-in</h3>
          <div>
            <p className="text-xs text-muted-foreground">Account email</p>
          <p className="text-sm font-medium text-foreground">{user?.email || '—'}</p>
          <p className="text-xs text-muted-foreground">Email verification status is available from your account controls.</p>
          <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); changeEmail.mutate(newEmail); }}>
            <Input label="Change sign-in email" type="email" required value={newEmail} onChange={(event) => setNewEmail(event.target.value)} />
            <Button className="sm:mt-6" type="submit" isLoading={changeEmail.isPending}>Send confirmation</Button>
          </form>
          {changeEmail.isSuccess && <p className="text-sm text-success">{changeEmail.data?.message}</p>}
          {changeEmail.isError && <p className="text-sm text-danger">Could not send confirmation to that address.</p>}
          <Button variant="outline" onClick={() => verifyEmail.mutate()} isLoading={verifyEmail.isPending}>Send verification email</Button>
          {verifyEmail.isSuccess && <p className="text-sm text-success">{verifyEmail.data?.message}</p>}
          {verifyEmail.isError && <p className="text-sm text-danger">Could not send a verification email.</p>}
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Account ID</p>
            <p className="break-all font-mono text-sm text-foreground">{user?.accountId || 'Account link pending'}</p>
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-card-foreground">Product catalog</h3>
          <p className="text-sm text-muted-foreground">Browse products offered on the platform. Company access follows its subscription.</p>
          <div className="grid gap-3 sm:grid-cols-2">{products.map((product) => <div key={product.code} className="rounded-md border border-border p-4">
            <span className="font-medium text-foreground">{product.name}</span><span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs capitalize text-muted-foreground">{product.status.replace('_', ' ')}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{product.description}</span>
            {product.code === 'CRM' && product.status === 'available' ? <Link href="/dashboard" className="mt-3 inline-block text-sm text-brand underline">Open CRM</Link> : <span className="mt-3 inline-block text-xs text-muted-foreground">Not available yet</span>}
          </div>)}</div>
          <Link href="/plans" className="text-sm text-brand underline">Compare plans</Link>
        </section>

        <section className="space-y-3 rounded-lg border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-card-foreground">Security</h3>
          <p className="text-sm text-muted-foreground">Revoke other sign-in sessions. This session will remain active.</p>
          <Button variant="outline" onClick={() => revokeSessions.mutate()} isLoading={revokeSessions.isPending}>Sign out other sessions</Button>
          {revokeSessions.isSuccess && <p className="text-sm text-success">Other sessions were revoked.</p>}
          {revokeSessions.isError && <p className="text-sm text-danger">Could not revoke other sessions.</p>}
        </section>

        <p className="text-sm text-muted-foreground">
          <Link href="/profile" className="text-brand underline underline-offset-4">CRM profile</Link>
          {' '}contains your product-specific display details.
        </p>
      </div>
    </DashboardLayout>
  );
}
