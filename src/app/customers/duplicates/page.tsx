'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import api, { getApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

type DuplicateCustomer = { _id: string; name: string; email?: string; phone?: string; company?: string };
type Group = { type: 'email' | 'phone'; value: string; records: DuplicateCustomer[] };
type Selection = { masterId: string; duplicateIds: string[] };

export default function CustomerDuplicatesPage() {
  const queryClient = useQueryClient();
  const [selections, setSelections] = useState<Record<string, Selection>>({});
  const [message, setMessage] = useState('');
  const { hasPermission } = useAuthStore();
  const canMerge = hasPermission('customer.update');
  const { data, isLoading, error } = useQuery({ queryKey: ['customers', 'duplicates'], queryFn: async () => (await api.get('/customers/duplicates')).data.data as Group[] });
  const merge = useMutation({ mutationFn: async (selection: Selection) => (await api.post('/customers/merge', selection)).data, onSuccess: () => { setMessage('Customer records merged. Related records and history now point to the primary customer.'); setSelections({}); queryClient.invalidateQueries({ predicate: (query) => ['customers', 'contacts', 'deals', 'tasks', 'invoices', 'quotations', 'follow-ups', 'activities', 'notes', 'comments', 'files', 'industry', 'audit-logs'].includes(String(query.queryKey[0])) }); } });
  const groups = data || [];

  const setMaster = (key: string, masterId: string) => setSelections((current) => ({ ...current, [key]: { masterId, duplicateIds: current[key]?.duplicateIds.filter((id) => id !== masterId) || [] } }));
  const toggleDuplicate = (key: string, masterId: string, id: string) => setSelections((current) => { const selection = current[key] || { masterId, duplicateIds: [] }; const duplicateIds = selection.duplicateIds.includes(id) ? selection.duplicateIds.filter((item) => item !== id) : [...selection.duplicateIds, id]; return { ...current, [key]: { ...selection, duplicateIds } }; });

  return <DashboardLayout><main className="mx-auto max-w-5xl space-y-5"><header><p className="text-sm text-muted-foreground">Customers</p><h1 className="text-2xl font-semibold">Review possible duplicates</h1><p className="text-sm text-muted-foreground">Matches use the same email address or phone number. Choose a primary record and explicitly select the records to merge. Related CRM records, appointments, buyer requirements, and site visits move to the primary customer. Duplicates are archived; lead conversion history is retained. Resolve contacts with the same email before merging.</p></header>
    {message && <p role="status" className="rounded border border-success/30 bg-success/5 p-3 text-sm text-success">{message}</p>}{error && <p role="alert" className="text-sm text-danger">{getApiError(error, 'Could not load possible duplicates').message}</p>}{merge.error && <p role="alert" className="text-sm text-danger">{getApiError(merge.error, 'Could not merge these records').message}</p>}
    {isLoading ? <p role="status">Looking for duplicate records…</p> : groups.length === 0 ? <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">No matching customer records found.</p> : <div className="space-y-4">{groups.map((group) => {
      const key = `${group.type}:${group.value}`; const selection = selections[key] || { masterId: '', duplicateIds: [] };
      return <section key={key} className="space-y-3 rounded-xl border border-border bg-card p-4"><h2 className="font-medium">Same {group.type}: <span className="font-normal text-muted-foreground">{group.value}</span></h2><div className="space-y-2">{group.records.map((record) => <div key={record._id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"><label className="flex min-w-52 flex-1 items-center gap-2 text-sm"><input type="radio" name={`master-${key}`} checked={selection.masterId === record._id} onChange={() => setMaster(key, record._id)} /><span><strong>{record.name}</strong>{record.company ? ` · ${record.company}` : ''}<span className="block text-xs text-muted-foreground">{record.email || 'No email'} · {record.phone || 'No phone'}</span></span></label><label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" disabled={!selection.masterId || selection.masterId === record._id} checked={selection.duplicateIds.includes(record._id)} onChange={() => toggleDuplicate(key, selection.masterId, record._id)} />Merge this record</label></div>)}</div><Button type="button" disabled={!canMerge || merge.isPending || !selection.masterId || !selection.duplicateIds.length} isLoading={merge.isPending} onClick={() => { setMessage(''); merge.mutate(selection); }}>Merge selected records</Button></section>;
    })}</div>}
  </main></DashboardLayout>;
}
