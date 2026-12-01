'use client';

import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import { useCatalogProducts } from '@/hooks/useCatalog';

export default function ProductsPage() {
  const { data: products = [], isLoading, error } = useCatalogProducts();
  return <DashboardLayout><div className="mx-auto max-w-5xl space-y-6">
    <header><h1 className="text-2xl font-bold text-foreground">Products</h1><p className="mt-1 text-sm text-muted-foreground">Explore products available to your company.</p></header>
    {isLoading ? <p className="text-sm text-muted-foreground">Loading products…</p> : error ? <p role="alert" className="text-sm text-danger">Could not load the product catalog.</p> : <div className="grid gap-4 md:grid-cols-2">
      {products.map((product) => <section key={product.code} className="flex flex-col rounded-lg border border-border bg-card p-5">
        <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-semibold text-card-foreground">{product.name}</h2><span className="rounded-full bg-muted px-2.5 py-1 text-xs capitalize text-muted-foreground">{product.status.replace('_', ' ')}</span></div>
        <p className="mt-2 flex-1 text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><Link href={`/plans?product=${product.code}`} className="text-sm text-brand underline">View plans</Link>{product.code === 'CRM' && product.status === 'available' ? <Link href="/dashboard"><Button size="sm">Open CRM</Button></Link> : <span className="text-xs text-muted-foreground">Availability announced soon</span>}</div>
      </section>)}
    </div>}
  </div></DashboardLayout>;
}
