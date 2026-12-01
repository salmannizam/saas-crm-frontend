'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useTenant } from '@/hooks/useTenants';
import { useTenantMembers, useMembershipAction } from '@/hooks/useMemberships';
import { useAuthStore } from '@/stores/authStore';
import { useOffices } from '@/hooks/useOffices';
import { Office } from '@/types/office';
import { TenantMember } from '@/types/membership';

export default function CompanyMembersPage() {
  const { formatDate } = useWorkspaceFormat();
  const { id } = useParams<{ id: string }>();
  const { data: company } = useTenant(id);
  const { data, isLoading, error } = useTenantMembers(id);
  const action = useMembershipAction(id);
  const { data: offices = [] } = useOffices();
  const accountId = useAuthStore((state) => state.user?.accountId);
  const isOwner = company?.ownerAccountId === accountId;
  const [email, setEmail] = useState('');

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await action.mutateAsync({ action: 'invite', email });
      setEmail('');
    } catch {
      // Error details are shown below the form.
    }
  };

  const runAction = async (name: Parameters<typeof action.mutateAsync>[0]['action'], memberId: string) => {
    try { await action.mutateAsync({ action: name, id: memberId }); } catch { /* shown in the page */ }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <Link href="/companies" className="text-sm text-brand underline">Your companies</Link>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">{company?.name || 'Company'} members</h2>
          <p className="mt-1 text-sm text-muted-foreground">Invite people with their account email. They can belong to multiple companies.</p>
        </div>

        {isOwner && <form onSubmit={invite} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-end">
          <div className="flex-1"><Input label="Email address" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <Button type="submit" isLoading={action.isPending}>Send invitation</Button>
        </form>}
        {isOwner && action.error && <p role="alert" className="text-sm text-danger">{action.error instanceof Error ? action.error.message : 'Could not update membership.'}</p>}

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-5 py-4"><h3 className="font-semibold text-card-foreground">Members</h3></div>
          {isLoading ? <p className="p-5 text-sm text-muted-foreground">Loading members…</p>
            : error ? <p role="alert" className="p-5 text-sm text-danger">Could not load members. You may need owner access.</p>
            : !data?.members.length ? <p className="p-5 text-sm text-muted-foreground">No active members yet.</p>
            : <div className="divide-y divide-border">
              {data.members.map((member) => (
                <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-medium text-card-foreground">{member.email || 'Account'}</p>
                    <p className="text-xs capitalize text-muted-foreground">{member.isOwner ? 'Owner' : `${member.status} · ${member.roleName || 'No role'}`} · {member.allOffices || member.isOwner || member.roleOfficeScope === 'all' ? 'All offices' : offices.filter((office) => member.officeIds?.includes(office.id)).map((office) => office.name).join(', ') || 'No office access'}</p>
                  </div>
                  {isOwner && !member.isOwner && <div className="flex gap-2">
                    {member.status === 'active' && <Button size="sm" variant="outline" onClick={() => runAction('suspend', member.id)}>Suspend</Button>}
                    {member.status === 'suspended' && <Button size="sm" variant="outline" onClick={() => runAction('reactivate', member.id)}>Reactivate</Button>}
                    {!['revoked', 'left'].includes(member.status) && <Button size="sm" variant="destructive" onClick={() => runAction('revoke-member', member.id)}>Revoke</Button>}
                  </div>}
                  {isOwner && !member.isOwner && member.status === 'active' && <MemberOfficeAssignment member={member} offices={offices} onSave={(officeIds, allOffices) => action.mutateAsync({ action: 'assign-offices', id: member.id, officeIds, allOffices })} saving={action.isPending} />}
                </div>
              ))}
            </div>}
        </section>

        {!!data?.invitations.length && <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-5 py-4"><h3 className="font-semibold text-card-foreground">Invitations</h3></div>
          <div className="divide-y divide-border">
            {data.invitations.map((invitation) => (
              <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-medium text-card-foreground">{invitation.email}</p>
                  <p className="text-xs capitalize text-muted-foreground">{invitation.status}{invitation.status === 'pending' ? ` · expires ${formatDate(invitation.expiresAt)}` : ''}</p>
                </div>
                {isOwner && <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => runAction('resend', invitation.id)}>Resend</Button>
                  {invitation.status === 'pending' && <Button size="sm" variant="destructive" onClick={() => runAction('revoke-invitation', invitation.id)}>Revoke</Button>}
                </div>}
              </div>
            ))}
          </div>
        </section>}
      </div>
    </DashboardLayout>
  );
}

function MemberOfficeAssignment({ member, offices, onSave, saving }: { member: TenantMember; offices: Office[]; onSave: (ids: string[], all: boolean) => Promise<unknown>; saving: boolean }) {
  const [allOffices, setAllOffices] = useState(member.allOffices !== false);
  const [officeIds, setOfficeIds] = useState<string[]>(member.officeIds || []);

  return <div className="flex flex-wrap items-center gap-2">
    <label className="flex items-center gap-1 text-xs text-muted-foreground"><input type="checkbox" checked={allOffices} onChange={(event) => setAllOffices(event.target.checked)} /> All offices</label>
    {!allOffices && <select aria-label={`Office access for ${member.email}`} multiple value={officeIds} onChange={(event) => setOfficeIds(Array.from(event.target.selectedOptions, (option) => option.value))} className="max-w-48 rounded-md border border-input bg-background px-2 py-1 text-xs">
      {offices.filter((office) => office.status === 'active').map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}
    </select>}
    <Button size="sm" variant="outline" isLoading={saving} disabled={!allOffices && officeIds.length === 0} onClick={() => onSave(officeIds, allOffices).catch(() => undefined)}>Save offices</Button>
  </div>;
}
