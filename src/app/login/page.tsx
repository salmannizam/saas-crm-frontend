'use client';
import ThemeToggle from '@/components/ThemeToggle';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useLogin, useMe, useSelectTenant } from '@/hooks/useAuth';
import { LoginResult } from '@/types/auth';
import api from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { mutate: login, isPending, error } = useLogin();
  const selectTenant = useSelectTenant();
  const [tenantChoice, setTenantChoice] = useState<LoginResult | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [loginMessage, setLoginMessage] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const { isLoading: meLoading } = useMe({ enabled: isAuthenticated && !user });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });
  const emailForReset = useWatch({ control, name: 'email' });

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const requested = new URLSearchParams(window.location.search).get('returnTo');
    if (requested && /^\/invitations\/[a-f0-9]{64}$/i.test(requested)) { router.replace(requested); return; }
    let active = true;
    api.get('/platform/me').then(() => { if (active) router.replace('/platform'); })
      .catch(() => { if (active) router.replace('/companies'); });
    return () => { active = false; };
  }, [isAuthenticated, user, router]);

  const onSubmit = (data: LoginFormData) => {
    setLoginMessage('');
    login(data, {
      onSuccess: (response) => {
        if (response.data?.requiresTenantSelection) {
          setTenantChoice(response.data);
          setSelectedTenantId(response.data.tenants?.[0]?.tenantId || '');
          return;
        }
        if (response.data?.requiresCompany) {
          if (response.data.onboardingToken) {
            sessionStorage.setItem('company-onboarding-token', response.data.onboardingToken);
            router.push('/onboarding/company');
          } else {
            setLoginMessage('Company setup is unavailable. Contact your administrator.');
          }
          return;
        }

      },
    });
  };

  const onSelectTenant = () => {
    if (!tenantChoice?.selectionToken || !selectedTenantId) return;
    const requestedPath = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('returnTo') : null;
    const inviteToken = tenantChoice.invitationOnly ? requestedPath?.match(/^\/invitations\/([a-f0-9]{64})$/i)?.[1] : undefined;
    if (tenantChoice.invitationOnly && !inviteToken) { setLoginMessage('Open the company invitation link to continue.'); return; }
    selectTenant.mutate({ selectionToken: tenantChoice.selectionToken, tenantId: selectedTenantId, invitationToken: inviteToken }, {
      onSuccess: (response) => {
        if (!response.data?.userId) return;

      },
    });
  };

  if (meLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-6 shadow-xl shadow-black/5 sm:p-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">
            Sign in to your account
          </h1>
          <p className="text-sm text-muted-foreground">
            Use your shared account to open the CRM product.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email"
            type="email"
            placeholder="name@company.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          {error && (
            <div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
              {error instanceof Error ? error.message : 'Login failed. Please check your credentials.'}
            </div>
          )}
          {loginMessage && <div className="rounded-md bg-danger/10 p-3 text-sm text-danger">{loginMessage}</div>}

          {tenantChoice?.requiresTenantSelection && (
            <div className="space-y-3 rounded-md border border-border p-4">
              <label htmlFor="login-tenant" className="block text-sm font-medium">Choose a company</label>
              <select id="login-tenant" value={selectedTenantId} onChange={(event) => setSelectedTenantId(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                {tenantChoice.tenants?.map((tenant) => <option key={tenant.tenantId} value={tenant.tenantId}>{tenant.name}</option>)}
              </select>
              {selectTenant.error && <p className="text-sm text-danger">{selectTenant.error.message}</p>}
              <Button type="button" className="w-full" isLoading={selectTenant.isPending} onClick={onSelectTenant}>Continue to company</Button>
            </div>
          )}

          {!tenantChoice && <Button
            type="submit"
            className="w-full"
            isLoading={isPending}
          >
            Sign in
          </Button>}
        </form>

        <button type="button" className="w-full text-center text-sm text-brand underline" onClick={async () => {
          if (!emailForReset) { setLoginMessage('Enter your email first, then request a password reset.'); return; }
          try { await api.post('/auth/password-reset', { email: emailForReset }); setResetNotice('If this account exists, reset instructions have been sent.'); }
          catch { setResetNotice('Could not send reset instructions. Try again later.'); }
        }}>Forgot password?</button>
        {resetNotice && <p className="text-center text-sm text-muted-foreground">{resetNotice}</p>}
      </div>
    </div>
  );
}
