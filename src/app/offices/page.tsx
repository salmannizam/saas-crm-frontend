'use client';

import { FormEvent, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useOffices, useSaveOffice } from '@/hooks/useOffices';
import { Office } from '@/types/office';

export default function OfficesPage() {
  const { data: offices = [], isLoading, error } = useOffices();
  const save = useSaveOffice();
  const [editing, setEditing] = useState<Office | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentOfficeId, setParentOfficeId] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');

  const reset = () => { setEditing(null); setName(''); setCode(''); setParentOfficeId(''); setCity(''); setCountry(''); };
  const selectOffice = (office: Office) => {
    setEditing(office); setName(office.name); setCode(office.code); setParentOfficeId(office.parentOfficeId || '');
    setCity(office.address?.city || ''); setCountry(office.address?.country || '');
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await save.mutateAsync({ id: editing?.id, name, code, parentOfficeId: parentOfficeId || null, address: { ...(editing?.address || {}), city, country }, status: editing?.status || 'active' });
      reset();
    } catch { /* displayed below */ }
  };

  return <DashboardLayout>
    <div className="mx-auto max-w-5xl space-y-6">
      <header><h1 className="text-2xl font-bold text-foreground">Offices</h1><p className="mt-1 text-sm text-muted-foreground">Manage this company’s branches and office hierarchy.</p></header>
      <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-2">
        <Input label="Office name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Office code" value={code} onChange={(e) => setCode(e.target.value)} required />
        <label className="block text-sm text-foreground">Parent office<select className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" value={parentOfficeId} onChange={(e) => setParentOfficeId(e.target.value)}><option value="">No parent</option>{offices.filter((office) => office.id !== editing?.id && office.status === 'active').map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}</select></label>
        <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
        <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        {save.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{save.error instanceof Error ? save.error.message : 'Could not save office.'}</p>}
        <div className="flex gap-2 sm:col-span-2"><Button type="submit" isLoading={save.isPending}>{editing ? 'Save changes' : 'Add office'}</Button>{editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}</div>
      </form>
      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <h2 className="border-b border-border px-5 py-4 font-semibold text-card-foreground">Company offices</h2>
        {isLoading ? <p className="p-5 text-sm text-muted-foreground">Loading offices…</p> : error ? <p role="alert" className="p-5 text-sm text-danger">Could not load offices. Check your office permissions.</p> : offices.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No offices yet. Add a branch above, or assign members to all offices.</p> : <div className="divide-y divide-border">{offices.map((office) => <div key={office.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="font-medium text-card-foreground">{office.name} <span className="text-xs text-muted-foreground">({office.code})</span></p><p className="text-xs text-muted-foreground">{office.parentOffice?.name ? `Reports to ${office.parentOffice.name} · ` : ''}{[office.address?.city, office.address?.country].filter(Boolean).join(', ') || 'No address'} · {office.status}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => selectOffice(office)}>Edit</Button><Button size="sm" variant="outline" onClick={() => save.mutate({ id: office.id, name: office.name, code: office.code, parentOfficeId: office.parentOfficeId, address: office.address, status: office.status === 'active' ? 'inactive' : 'active' })}>{office.status === 'active' ? 'Deactivate' : 'Reactivate'}</Button></div></div>)}</div>}
      </section>
    </div>
  </DashboardLayout>;
}
