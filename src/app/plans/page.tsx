'use client';

import { useSearchParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import { useCatalogPlans, useCatalogProducts } from '@/hooks/useCatalog';
import Link from 'next/link';
import { useTenantStore } from '@/stores/tenantStore';
import { formatMinorCurrency } from '@/lib/workspace-format';

const ENTITLEMENT_LABELS: Record<string, string> = {
  'crm.core': 'CRM workspace', 'crm.reports': 'Advanced reporting', 'crm.integrations': 'Integrations',
  'crm.industry': 'Appointment scheduling and real estate workflows',
  'hrms.core': 'HRMS workspace', 'nivaaspay.core': 'NivaasPay workspace', seats: 'Member seats', offices: 'Offices',
  storage_bytes: 'Storage', leads_per_month: 'Leads per month', api_calls_per_month: 'API calls per month',
};

export default function PlansPage() {
  const searchParams = useSearchParams();
  const productCode = searchParams.get('product') || undefined;
  const activeTenantId = useTenantStore((state) => state.activeTenantId);
  const { data: products = [] } = useCatalogProducts();
  const { data: plans = [], isLoading, error } = useCatalogPlans(productCode, activeTenantId);
  const productName = products.find((product) => product.code === productCode)?.name || 'All products';

  const formatPrice = (minor: number, currency: string, interval: string) => {
    const price = formatMinorCurrency(minor, currency);
    return `${price}${interval === 'one_time' ? ' once' : ` / ${interval === 'yearly' ? 'year' : 'month'}`}`;
  };

  return <DashboardLayout><div className="mx-auto max-w-6xl space-y-6">
    <header><h1 className="text-2xl font-bold text-foreground">Plans</h1><p className="mt-1 text-sm text-muted-foreground">Eligible {productName} plans for your company’s industry.</p></header>
    <div className="flex flex-wrap gap-2"><a href="/plans" className={`rounded-md border px-3 py-1.5 text-sm ${!productCode ? 'border-primary text-brand' : 'border-border text-muted-foreground'}`}>All products</a>{products.map((product) => <a key={product.code} href={`/plans?product=${product.code}`} className={`rounded-md border px-3 py-1.5 text-sm ${productCode === product.code ? 'border-primary text-brand' : 'border-border text-muted-foreground'}`}>{product.name}</a>)}</div>
    {!activeTenantId ? <p className="text-sm text-muted-foreground"><Link href="/companies" className="text-brand underline">Choose a company</Link> to view eligible plans.</p> : isLoading ? <p className="text-sm text-muted-foreground">Loading plans…</p> : error ? <p role="alert" className="text-sm text-danger">Could not load published plans.</p> : plans.length === 0 ? <section className="rounded-lg border border-border bg-card p-6"><h2 className="font-semibold text-card-foreground">No eligible plans available</h2><p className="mt-2 text-sm text-muted-foreground">No published plans currently match your company’s industry. Contact support for availability.</p></section> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{plans.map((plan) => <section key={plan._id} className="flex flex-col rounded-lg border border-border bg-card p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-card-foreground">{plan.name}</h2><p className="text-xs text-muted-foreground">{plan.productCode} · version {plan.version}</p></div></div><p className="mt-4 text-2xl font-bold text-foreground">{formatPrice(plan.priceMinorUnits, plan.currency, plan.billingInterval)}</p>{plan.trialPolicy?.enabled && <p className="mt-1 text-sm text-muted-foreground">{plan.trialPolicy.days}-day trial</p>}<ul className="mt-5 flex-1 space-y-2 border-t border-border pt-4">{plan.entitlements.map((item) => <li key={item.key} className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">{ENTITLEMENT_LABELS[item.key] || item.key}</span><span className="text-right font-medium text-card-foreground">{item.type === 'feature' ? (item.value ? 'Included' : 'Not included') : Number(item.value).toLocaleString()}</span></li>)}</ul>{activeTenantId ? <Link href={`/companies/${activeTenantId}/billing?product=${plan.productCode}&plan=${plan._id}`} className="mt-5"><Button className="w-full">Choose plan</Button></Link> : <Link href="/companies" className="mt-5"><Button className="w-full">Choose a company</Button></Link>}</section>)}</div>}
    <p className="text-xs text-muted-foreground">Manage your subscription, billing status and usage from company billing.</p>
  </div></DashboardLayout>;
}
