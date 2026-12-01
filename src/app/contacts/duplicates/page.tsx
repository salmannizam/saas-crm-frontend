'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import api, { getApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

type ContactRecord = { _id: string; firstName: string; lastName?: string; email: string; phone?: string };
type Group = { type: 'email' | 'phone'; value: string; customerId: string; records: ContactRecord[] };
type Selection = { masterId: string; duplicateIds: string[] };

export default function ContactDuplicatesPage() {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuthStore();
  const canMerge = hasPermission('contact.update');
  const [selections, setSelections] = useState<Record<string, Selection>>({});
  const [message, setMessage] = useState('');
  const duplicates = useQuery({
    queryKey: ['contacts', 'duplicates', user?.tenantId, user?.id || user?._id],
    queryFn: async () => (await api.get('/contacts/duplicates')).data.data as Group[],
    enabled: !!user,
  });
  const merge = useMutation({
    mutationFn: async (selection: Selection) => (await api.post('/contacts/merge', selection)).data,
    onSuccess: () => {
      setMessage('Contact records merged. Related notes, files and history now point to the primary contact. Opt-outs were retained.');
      setSelections({});
      queryClient.invalidateQueries({ predicate: (query) => ['contacts', 'customers', 'follow-ups', 'activities', 'notes', 'comments', 'files', 'audit-logs'].includes(String(query.queryKey[0])) });
    },
  });
  const setMaster = (key: string, masterId: string) => setSelections((current) => ({
    ...current,
    [key]: { masterId, duplicateIds: current[key]?.duplicateIds.filter((id) => id !== masterId) || [] },
  }));
  const toggleDuplicate = (key: string, masterId: string, id: string) => setSelections((current) => {
    const selection = current[key] || { masterId, duplicateIds: [] };
    const duplicateIds = selection.duplicateIds.includes(id)
      ? selection.duplicateIds.filter((item) => item !== id)
      : [...selection.duplicateIds, id];
    return { ...current, [key]: { ...selection, duplicateIds } };
  });
  const groups = duplicates.data || [];

  return <DashboardLayout><main className="mx-auto max-w-5xl space-y-5">
    <header className="space-y-2"><p className="text-sm text-muted-foreground"><Link href="/contacts" className="hover:underline">Contacts</Link></p><h1 className="text-2xl font-semibold">Review possible duplicates</h1><p className="text-sm text-muted-foreground">Matches use the same email address or phone number within one customer. Choose a primary contact and explicitly select records to merge. Related notes, files and history move to the primary contact. The duplicate is archived and opt-outs are retained.</p></header>
    {message && <p role="status" className="rounded border border-success/30 bg-success/5 p-3 text-sm text-success">{message}</p>}
    {duplicates.error && <p role="alert" className="text-sm text-danger">{getApiError(duplicates.error, 'Could not load possible duplicates').message}</p>}
    {merge.error && <p role="alert" className="text-sm text-danger">{getApiError(merge.error, 'Could not merge these records').message}</p>}
    {duplicates.isLoading ? <p role="status">Looking for duplicate contacts…</p> : groups.length === 0 ? <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">No matching contact records found.</p> : <div className="space-y-4">{groups.map((group) => {
      const key = `${group.customerId}:${group.type}:${group.value}`;
      const selection = selections[key] || { masterId: '', duplicateIds: [] };
      return <section key={key} className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-medium">Same {group.type}: <span className="font-normal text-muted-foreground">{group.value}</span></h2>
        <div className="space-y-2">{group.records.map((record) => <div key={record._id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
          <label className="flex min-w-52 flex-1 items-center gap-2 text-sm"><input type="radio" name={`master-${key}`} checked={selection.masterId === record._id} onChange={() => setMaster(key, record._id)} /><span><strong>{record.firstName} {record.lastName || ''}</strong><span className="block text-xs text-muted-foreground">{record.email} · {record.phone || 'No phone'}</span></span></label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" disabled={!selection.masterId || selection.masterId === record._id} checked={selection.duplicateIds.includes(record._id)} onChange={() => toggleDuplicate(key, selection.masterId, record._id)} />Merge this record</label>
        </div>)}</div>
        <Button type="button" disabled={!canMerge || merge.isPending || !selection.masterId || !selection.duplicateIds.length} isLoading={merge.isPending} onClick={() => { setMessage(''); merge.mutate(selection); }}>Merge selected contacts</Button>
      </section>;
    })}</div>}
  </main></DashboardLayout>;
}
