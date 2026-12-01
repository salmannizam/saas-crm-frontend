'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { useTenantStore } from '@/stores/tenantStore';
import { useQueryClient } from '@tanstack/react-query';

interface InvitationView {
  email: string;
  status: string;
  expiresAt: string;
  company: { name: string; slug: string; status: string } | null;
}

export default function InvitationPage() {
  const { formatDate } = useWorkspaceFormat();
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const setActiveTenantId = useTenantStore((state) => state.setActiveTenantId);
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const returnTo = `/invitations/${token}`;
  const invitation = useQuery({
    queryKey: ['invitation', token],
    queryFn: async () => (await api.get(`/invitations/${token}`)).data.data as InvitationView,
    enabled: /^[a-f0-9]{64}$/i.test(token),
    retry: false,
  });

  const accept = useMutation({
    mutationFn: async () => (await api.post('/auth/accept-invitation', { token })).data.data,
    onSuccess: (result) => {
      setActiveTenantId(result.tenantId);
      setUser({
        id: result.userId, _id: result.userId, accountId: result.accountId, tenantId: result.tenantId,
        membershipId: result.membershipId, product: 'crm', products: result.products,
        email: result.email, firstName: result.firstName, lastName: result.lastName,
        roleId: result.roleId || '', roleName: result.roleName || '', permissions: result.permissions || [],
        canViewHierarchy: false, isSuperAdmin: false,
      });
      queryClient.clear();
      router.push('/companies');
    },
  });
  const decline = useMutation({ mutationFn: async () => api.post(`/invitations/${token}/decline`) });
  const matchingAccount = !!user && user.email.toLowerCase() === invitation.data?.email.toLowerCase();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-lg space-y-5 rounded-lg border border-border bg-card p-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">Company invitation</h1>
          {invitation.isLoading && <p className="mt-2 text-sm text-muted-foreground">Loading invitation…</p>}
          {invitation.error && <p role="alert" className="mt-2 text-sm text-danger">This invitation is invalid or unavailable.</p>}
          {invitation.data && <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <p><span className="font-medium text-foreground">{invitation.data.company?.name || 'Company'}</span> invited <span className="font-medium text-foreground">{invitation.data.email}</span>.</p>
            <p>Status: <span className="capitalize">{invitation.data.status}</span></p>
            {invitation.data.status === 'pending' && <p>Expires {formatDate(invitation.data.expiresAt, true)}.</p>}
          </div>}
        </div>

        {invitation.data?.status === 'pending' && !user && <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Sign in with the invited email, or create an account using that address to accept.</p>
          <div className="flex gap-3">
            <Link href={`/login?returnTo=${encodeURIComponent(returnTo)}`}><Button>Sign in</Button></Link>
            <Link href={`/register?invite=${encodeURIComponent(token)}`}><Button variant="outline">Create account</Button></Link>
          </div>
        </div>}

        {invitation.data?.status === 'pending' && user && !matchingAccount && <p role="alert" className="text-sm text-danger">You are signed in as {user.email}. Switch to the invited account to accept.</p>}
        {invitation.data?.status === 'pending' && matchingAccount && <div className="flex gap-3">
          <Button onClick={() => accept.mutate()} isLoading={accept.isPending}>Accept invitation</Button>
          <Button variant="outline" onClick={() => decline.mutate()} isLoading={decline.isPending}>Decline</Button>
        </div>}
        {(accept.error || decline.error) && <p role="alert" className="text-sm text-danger">Could not process this invitation. Ask the company owner to resend it.</p>}
        {decline.isSuccess && <p role="status" className="text-sm text-muted-foreground">Invitation declined.</p>}
      </section>
    </main>
  );
}
