 'use client';
import { useState } from 'react';
import { useCatalogItems, useSaveCatalogItem } from '@/hooks/useCatalogItems';
import { CatalogItem, CatalogItemData } from '@/types/catalog-item';
import { useAuthStore } from '@/stores/authStore';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Link from 'next/link';
export default function CatalogPage() {
  const [search, setSearch] = useState(''); const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CatalogItem | null>();
  const { currency, formatMoney } = useWorkspaceFormat();
  const { hasPermission } = useAuthStore();
  const { data, isLoading, error } = useCatalogItems({ search, page });
  const save = useSaveCatalogItem();
  const open = (item: CatalogItem | null) => { save.reset(); setEditing(item); };
  const canView = hasPermission('quotation.catalog.view');
  return <DashboardLayout><div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Products & services</h1><p className="text-muted-foreground">Company items for quotations. Existing document prices stay unchanged when you edit the catalog.</p></div>{hasPermission('quotation.catalog.create') && <Button disabled={save.isPending} onClick={() => open(null)}>Add item</Button>}</div>
    <Link href="/quotations" className="text-sm text-primary">Back to quotations</Link>
    {!canView ? <p role="alert">Catalog view permission is required.</p> : <>
    <Input aria-label="Search catalog" placeholder="Search name, SKU or category" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
    {error && <p role="alert" className="text-danger">{error.message}</p>}
    <div className="overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full text-left text-sm"><thead className="bg-muted text-muted-foreground"><tr>{['Item', 'Type / unit', 'Price', 'Status', 'Actions'].map(label => <th key={label} className="p-4">{label}</th>)}</tr></thead><tbody>
      {isLoading ? <tr><td colSpan={5} className="p-6">Loading catalog…</td></tr> : data?.items.map(item => <tr key={item._id} className="border-t border-border hover:bg-muted/40"><td className="p-4 font-medium">{item.name}<span className="block text-xs text-muted-foreground">{item.sku} · {item.category || 'Uncategorized'}</span></td><td className="p-4">{item.kind} / {item.unit}</td><td className="p-4 whitespace-nowrap">{formatMoney(item.price, item.currency)}</td><td className="p-4">{item.isActive ? 'Active' : 'Archived'}</td><td className="p-4">{hasPermission('quotation.catalog.update') && <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => open(item)}>Edit</Button>}</td></tr>)}
      {!isLoading && !error && !data?.items.length && <tr><td colSpan={5} className="p-6 text-muted-foreground">No catalog items match. Add an item or change your search.</td></tr>}
    </tbody></table></div>
    <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm">Page {page} · {data?.meta.total || 0} items</span><Button variant="outline" disabled={!data || page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</Button></div></>}
    {editing !== undefined && <section className="rounded-xl border border-border bg-card p-6" aria-label="Catalog item form"><h2 className="mb-4 text-lg font-semibold">{editing ? 'Edit item' : 'Add item'}</h2>{save.error && <p role="alert" className="mb-3 text-danger">{save.error.message}</p>}
      <form key={editing?._id || 'new'} onSubmit={event => { event.preventDefault(); if (save.isPending) return; const form = new FormData(event.currentTarget); const item: CatalogItemData = { sku: String(form.get('sku')), name: String(form.get('name')), kind: form.get('kind') as CatalogItemData['kind'], category: String(form.get('category') || ''), unit: String(form.get('unit')), currency: String(form.get('currency')).toUpperCase(), price: Number(form.get('price')), isActive: form.get('isActive') === 'on' }; save.mutate({ item, id: editing?._id, expectedUpdatedAt: editing?.updatedAt }, { onSuccess: () => setEditing(undefined) }); }}>
      <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
        <Input name="sku" label="SKU / code" required maxLength={60} pattern="[A-Za-z0-9_-]+" defaultValue={editing?.sku || ''} />
        <Input name="name" label="Name" required maxLength={200} defaultValue={editing?.name || ''} />
        <label className="space-y-1 text-sm font-medium">Type<select name="kind" defaultValue={editing?.kind || 'service'} className="block h-10 w-full rounded-lg border border-input bg-background px-3"><option value="product">Product</option><option value="service">Service</option></select></label>
        <Input name="unit" label="Unit" required maxLength={40} placeholder="Visit, hour, item…" defaultValue={editing?.unit || 'item'} />
        <Input name="category" label="Category" maxLength={80} defaultValue={editing?.category || ''} />
        <Input name="currency" label="Currency code" required pattern="[A-Za-z]{3}" maxLength={3} defaultValue={editing?.currency || currency} />
        <Input name="price" label="Unit price" type="number" required min={0} max={1000000000} step="0.0001" defaultValue={editing?.price || 0} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} />Active (uncheck to archive)</label>
        <div className="flex gap-3 sm:col-span-2"><Button type="submit" isLoading={save.isPending}>Save item</Button><Button type="button" variant="outline" onClick={() => setEditing(undefined)}>Cancel</Button></div>
      </fieldset></form></section>}
  </div></DashboardLayout>;
}
