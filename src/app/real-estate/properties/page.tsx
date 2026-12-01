'use client';

import { getApiError } from '@/lib/api';
import { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { PropertyItem, useCreateProperty, useProperties, usePropertyStatus, useUpdateProperty } from '@/hooks/useIndustry';

export default function PropertiesPage() {
  const { currency, formatMoney } = useWorkspaceFormat();
  const { hasPermission } = useAuthStore(); const canCreate = hasPermission('property.create'); const canUpdate = hasPermission('property.update');
  const [listingType, setListingType] = useState<'SALE' | 'RENT'>('SALE'); const [title, setTitle] = useState(''); const [propertyType, setPropertyType] = useState(''); const [address, setAddress] = useState(''); const [city, setCity] = useState(''); const [price, setPrice] = useState(''); const [bedrooms, setBedrooms] = useState(''); const [error, setError] = useState('');
  const properties = useProperties({ limit: '200' }); const create = useCreateProperty(); const updateStatus = usePropertyStatus();
  const edit = useUpdateProperty(); const [editing, setEditing] = useState<PropertyItem | null>(null);
  const pending = create.isPending || edit.isPending;
  const reset = () => {setEditing(null); setTitle(''); setPropertyType(''); setAddress(''); setCity(''); setPrice(''); setBedrooms(''); setError('');};
  const submit = (event: React.FormEvent) => {
    event.preventDefault(); if (pending) return; setError('');
    const payload = {title, listingType, price: Number(price), currency: editing?.currency || currency, propertyType, address, city, bedrooms: bedrooms ? Number(bedrooms) : null, bathrooms: editing?.bathrooms, area: editing?.area};
    const callbacks = {onSuccess: reset, onError: (error: unknown) => setError(getApiError(error, 'Property could not be saved').message)};
    if (editing) edit.mutate({id: editing._id, payload: {...payload, expectedUpdatedAt: editing.updatedAt}}, callbacks);
    else create.mutate(payload, callbacks);
  };
  const startEdit = (property: PropertyItem) => {setEditing(property); setTitle(property.title); setListingType(property.listingType); setPropertyType(property.propertyType); setAddress(property.address); setCity(property.city); setPrice(String(property.price)); setBedrooms(property.bedrooms == null ? '' : String(property.bedrooms)); setError(''); window.scrollTo({top: 0, behavior: 'auto'});};
  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-6"><header><p className="text-sm text-muted-foreground">Real estate</p><h1 className="text-2xl font-semibold">Properties</h1><p className="mt-1 text-sm text-muted-foreground">Track listings and availability. Matching uses exact currency and the buyer’s stated criteria.</p></header>
    {(canCreate || editing) && <form onSubmit={submit} className="grid gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4"><h2 className="font-semibold sm:col-span-2 lg:col-span-4">{editing ? 'Edit property' : 'Add a property'}</h2>
      <label className="space-y-1 text-sm">Listing title<input required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
      <label className="space-y-1 text-sm">Listing type<select value={listingType} onChange={(e) => setListingType(e.target.value as 'SALE' | 'RENT')} className="h-10 w-full rounded border border-input bg-background px-3"><option value="SALE">For sale</option><option value="RENT">For rent</option></select></label>
      <label className="space-y-1 text-sm">Property type<input required maxLength={120} value={propertyType} onChange={(e) => setPropertyType(e.target.value)} placeholder="Apartment, house…" className="h-10 w-full rounded border border-input bg-background px-3" /></label>
      <label className="space-y-1 text-sm">Price ({editing?.currency || currency})<input required min="0" step="0.01" type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
      <label className="space-y-1 text-sm">Address<input required maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
      <label className="space-y-1 text-sm">City<input required maxLength={100} value={city} onChange={(e) => setCity(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
      <label className="space-y-1 text-sm">Bedrooms<input min="0" type="number" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="h-10 w-full rounded border border-input bg-background px-3" /></label>
      <div className="flex items-end justify-end"><Button type="submit" disabled={pending} isLoading={pending}>{editing ? 'Save changes' : 'Add listing'}</Button>{editing && <Button type="button" variant="ghost" disabled={pending} onClick={reset}>Cancel edit</Button>}</div>
      {error && <p role="alert" className="text-sm text-danger sm:col-span-2 lg:col-span-4">{error}</p>}
    </form>}
    <section className="overflow-hidden rounded-xl border border-border bg-card"><div className="border-b border-border p-4"><h2 className="font-semibold">Listings</h2></div>{properties.isLoading ? <p className="p-5 text-sm text-muted-foreground">Loading properties…</p> : properties.isError ? <p role="alert" className="p-5 text-sm text-danger">Properties could not be loaded.</p> : properties.data?.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Property</th><th className="p-3">Location</th><th className="p-3">Type</th><th className="p-3">Price</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{properties.data.map((property: PropertyItem) => <tr key={property._id} className="border-t border-border"><td className="p-3"><p className="font-medium">{property.title}</p><p className="text-xs text-muted-foreground">{property.address}</p></td><td className="p-3">{property.city}</td><td className="p-3">{property.propertyType} · {property.listingType === 'SALE' ? 'Sale' : 'Rent'}{property.bedrooms !== undefined ? ` · ${property.bedrooms} bed` : ''}</td><td className="p-3">{formatMoney(property.price, property.currency)}</td><td className="p-3">{canUpdate ? <select aria-label={`Availability for ${property.title}`} value={property.status} disabled={updateStatus.isPending} onChange={(e) => updateStatus.mutate({ id: property._id, status: e.target.value })} className="rounded border border-input bg-background px-2 py-1"><option value="AVAILABLE">Available</option><option value="UNDER_OFFER">Under offer</option><option value="SOLD">Sold</option><option value="RENTED">Rented</option><option value="WITHDRAWN">Withdrawn</option></select> : property.status}</td><td className="p-3">{canUpdate && <Button size="sm" variant="outline" disabled={pending} onClick={() => startEdit(property)}>Edit</Button>}</td></tr>)}</tbody></table></div> : <p className="p-5 text-sm text-muted-foreground">No properties have been added yet.</p>}{updateStatus.isError && <p role="alert" className="p-4 text-sm text-danger">Could not update property availability.</p>}</section>
  </main></DashboardLayout>;
}
