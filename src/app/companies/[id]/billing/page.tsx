'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { launchPaymentCheckout } from '@/lib/payment-checkout';
import { FormEvent, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useTenant } from '@/hooks/useTenants';
import { useBillingActions, useBillingOverview } from '@/hooks/useBilling';
import { useCatalogPlans, useCatalogProducts } from '@/hooks/useCatalog';
import { useAuthStore } from '@/stores/authStore';
import { BillingContact } from '@/types/subscription';
import { formatMinorCurrency } from '@/lib/workspace-format';

const LABELS: Record<string, string> = { seats: 'Members', offices: 'Offices', storage_bytes: 'Storage', leads_per_month: 'Leads / month', api_calls_per_month: 'API calls / month' };

function displayValue(key: string, value: number | boolean) {
  if (typeof value === 'boolean') return value ? 'Included' : 'Not included';
  if (key === 'storage_bytes') return `${(value / (1024 ** 3)).toFixed(value >= 1024 ** 3 ? 1 : 2)} GB`;
  return Number(value).toLocaleString();
}

export default function CompanyBillingPage() {
  const { formatDate } = useWorkspaceFormat();
  const { id: tenantId } = useParams<{ id: string }>();
  const params = useSearchParams();
  const productCode = (params.get('product') || 'CRM').toUpperCase();
  const checkoutResult = params.get('checkout');
  const accountId = useAuthStore((state) => state.user?.accountId);
  const { data: company } = useTenant(tenantId);
  const { data, isLoading, error } = useBillingOverview(tenantId, productCode);
  const { data: products = [] } = useCatalogProducts();
  const { data: plans = [], isLoading: plansLoading, isError: plansError } = useCatalogPlans(productCode, tenantId);
  const actions = useBillingActions(tenantId);
  const subscription = data?.subscription;
  const subscriptionOpen = !!subscription && !['cancelled', 'expired'].includes(subscription.status);
  const isOwner = company?.ownerAccountId === accountId;
  const [selectedPlanId, setPlanId] = useState('');
  const requestedPlanId = selectedPlanId || params.get('plan') || '';
  const planId = plans.some((plan) => plan._id === requestedPlanId) ? requestedPlanId : plans[0]?._id || '';
  const [contactDraft, setContact] = useState<BillingContact | null>(null);
  const contact = contactDraft || subscription?.billingContact || { name: '', email: '', phone: '', taxId: '', address: {} };
  const [message, setMessage] = useState('');
  const errorMessage = useMemo(() => Object.values(actions).find((mutation) => mutation.error)?.error, [actions]);



  const submit = async (event: FormEvent) => {
    event.preventDefault(); setMessage('');
    try {
      if (subscriptionOpen && subscription) {
        await actions.updateContact.mutateAsync({ id: subscription.id, contact });
        setMessage('Billing contact updated.');
      } else {
        const result = await actions.start.mutateAsync({ planId, billingContact: contact });
        if (!await launchPaymentCheckout(result)) setMessage('Subscription started.');
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Checkout unavailable'); }
  };

  const choosePlan = async (nextPlanId: string) => {
    if (!subscription || nextPlanId === subscription.currentPlan.planId) return;
    try { await actions.changePlan.mutateAsync({ id: subscription.id, planId: nextPlanId }); setMessage('Plan change scheduled for the end of this billing period.'); } catch { /* shown below */ }
  };

  return <DashboardLayout><div className="mx-auto max-w-5xl space-y-6">
    <header><Link href={`/companies/${tenantId}/members`} className="text-sm text-brand underline">{company?.name || 'Company'}</Link><h1 className="mt-2 text-2xl font-bold text-foreground">Billing and subscription</h1><p className="mt-1 text-sm text-muted-foreground">Manage product subscriptions, billing contacts, invoices, and payment status.</p></header>
    <div className="flex flex-wrap gap-2">{products.map((product) => <Link key={product.code} href={`/companies/${tenantId}/billing?product=${product.code}`} className={`rounded-md border px-3 py-1.5 text-sm ${productCode === product.code ? 'border-primary text-brand' : 'border-border text-muted-foreground'}`}>{product.name}</Link>)}</div>
    {['success', 'returned'].includes(checkoutResult || '') && <p role="status" className="rounded-md border border-border bg-card p-4 text-sm">Checkout returned. Subscription status updates after the payment provider confirms the payment.</p>}
    {checkoutResult === 'cancelled' && <p role="status" className="rounded-md border border-border bg-card p-4 text-sm">Checkout was cancelled. You can retry when you are ready.</p>}
    {!isOwner && <p role="alert" className="rounded-md border border-border bg-card p-4 text-sm text-muted-foreground">Billing controls are available to the company owner.</p>}
    {isLoading ? <p className="text-sm text-muted-foreground">Loading billing details…</p> : error ? <p role="alert" className="text-sm text-danger">Could not load billing details. Only the company owner can view this page.</p> : <>
      <section className="rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-wide text-muted-foreground">{productCode} subscription</p><h2 className="mt-1 text-xl font-semibold text-card-foreground">{subscription?.currentPlan.planName || 'No subscription'}{subscription ? ` · v${subscription.currentPlan.planVersion}` : ''}</h2><p className="mt-1 text-sm capitalize text-muted-foreground">{subscription?.status.replace('_', ' ') || 'Choose a published plan to get started'}{subscription?.cancelAtPeriodEnd ? ' · Cancels at period end' : ''}</p></div>{subscription && <div className="text-right"><p className="text-lg font-semibold text-card-foreground">{formatMinorCurrency(subscription.currentPlan.priceMinorUnits, subscription.currentPlan.currency)} / {subscription.currentPlan.billingInterval}</p><p className="text-xs text-muted-foreground">{subscription.currentPeriodEndsAt ? `Period ends ${formatDate(subscription.currentPeriodEndsAt)}` : subscription.trialEndsAt ? `Trial ends ${formatDate(subscription.trialEndsAt)}` : ''}</p></div>}</div>
        {subscription?.providerCode === 'cashfree' && <p className="mt-3 text-sm text-muted-foreground">Cashfree recurring payments start after mandate authorization and bank notification. Access is confirmed after payment. To change plans, cancel renewal and select the new plan after this period ends. A cancelled mandate cannot be reactivated.</p>}
        {subscription?.planChangePending && <p role="status" className="text-sm text-warning">A plan change is pending. Contact support for provider reconciliation before trying another change or switching industry.</p>}{subscription?.scheduledPlan && <p className="mt-3 rounded bg-muted p-3 text-sm text-muted-foreground">Next plan: {subscription.scheduledPlan.planName} from {subscription.scheduledPlanEffectiveAt ? formatDate(subscription.scheduledPlanEffectiveAt) : 'the next period'}.</p>}
        {subscription?.gracePeriodEndsAt && <p role="alert" className="mt-3 rounded bg-danger/10 p-3 text-sm text-danger">Payment needs attention. Grace period ends {formatDate(subscription.gracePeriodEndsAt)}.</p>}
        {subscription && <div className="mt-5 flex flex-wrap gap-2">{['incomplete', 'past_due', 'grace_period'].includes(subscription.status) && <Button onClick={async () => { try { const result = await actions.retry.mutateAsync(subscription.id); await launchPaymentCheckout(result); } catch (error) { setMessage(error instanceof Error ? error.message : 'Checkout unavailable'); } }} isLoading={actions.retry.isPending}>Retry payment</Button>}{subscription.cancelAtPeriodEnd && subscription.providerCode !== 'cashfree' && <Button variant="outline" onClick={() => actions.reactivate.mutate(subscription.id)} isLoading={actions.reactivate.isPending}>Reactivate subscription</Button>}{['active', 'trial'].includes(subscription.status) && !subscription.cancelAtPeriodEnd && subscription.providerCode !== 'cashfree' && <Button variant="outline" onClick={() => { if (confirm('Cancel this subscription at the end of the current period?')) actions.cancel.mutate(subscription.id); }} isLoading={actions.cancel.isPending}>Cancel at period end</Button>}</div>}
      </section>

      {subscription && <section className="rounded-lg border border-border bg-card p-5"><h2 className="font-semibold text-card-foreground">Usage against plan limits</h2><p className="mt-1 text-sm text-muted-foreground">Invited members reserve seats. Lead usage resets at the start of each UTC month. Existing resources remain available after a downgrade; new additions stop at the plan limit.</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{data?.limits.filter((item) => item.type !== 'feature').map((limit) => { const current = limit.key === 'seats' ? data.usage.seats : limit.key === 'offices' ? data.usage.offices : limit.key === 'storage_bytes' ? data.usage.storageBytes : limit.key === 'leads_per_month' ? data.usage.leadsPerMonth : limit.key === 'api_calls_per_month' ? data.usage.apiCallsPerMonth : 0; const exceeded = typeof limit.value === 'number' && Number(current) > limit.value; const atLimit = typeof limit.value === 'number' && Number(current) >= limit.value; return <div key={limit.key} className={`rounded-md border p-3 ${atLimit ? 'border-destructive bg-danger/5' : 'border-border'}`}><p className="text-sm text-muted-foreground">{LABELS[limit.key] || limit.key}</p><p className="mt-1 font-semibold text-card-foreground">{Number(current).toLocaleString()} / {displayValue(limit.key, limit.value)}</p>{atLimit && <p className="mt-2 text-xs text-danger">{limit.key === 'leads_per_month' ? 'Monthly usage limit reached. Usage resets at the start of the next UTC month, or choose a plan with a higher allowance.' : exceeded ? 'Over plan limit. Remove or deactivate resources, or choose a plan with a higher allowance.' : 'Limit reached. Remove or deactivate resources, or choose a plan with a higher allowance.'}</p>}</div>; })}{data?.limits.filter((item) => item.type !== 'feature').length === 0 && <p className="text-sm text-muted-foreground">This plan does not define usage limits.</p>}</div></section>}

      {isOwner && <section className="rounded-lg border border-border bg-card p-5"><h2 className="font-semibold text-card-foreground">{subscriptionOpen ? 'Change plan' : 'Select a plan'}</h2>{plansLoading ? <p className="mt-2 text-sm text-muted-foreground">Loading eligible plans…</p> : plansError ? <p role="alert" className="mt-2 text-sm text-danger">Unable to load eligible plans. Refresh to try again.</p> : plans.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{plans.map((plan) => <label key={plan._id} className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-4"><input type="radio" name="plan" value={plan._id} checked={planId === plan._id} onChange={() => setPlanId(plan._id)} /><span className="flex-1"><span className="block font-medium text-card-foreground">{plan.name} · v{plan.version}</span><span className="block text-sm text-muted-foreground">{formatMinorCurrency(plan.priceMinorUnits, plan.currency)} / {plan.billingInterval}</span>{plan.trialPolicy.enabled && <span className="block text-xs text-muted-foreground">{plan.trialPolicy.days}-day trial</span>}</span>{subscriptionOpen && plan._id === subscription?.currentPlan.planId && <span className="text-xs text-brand">Current</span>}</label>)}</div> : <p className="mt-2 text-sm text-muted-foreground">No published {productCode} plans match your company’s industry.</p>}
        <form onSubmit={submit} className="mt-5 space-y-4 border-t border-border pt-5"><h3 className="font-medium text-card-foreground">Billing contact</h3><div className="grid gap-3 sm:grid-cols-2"><Input label="Name" required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} /><Input label="Email" type="email" required value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /><Input label="Phone" type="tel" required value={contact.phone || ''} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /><Input label="Tax ID" value={contact.taxId || ''} onChange={(e) => setContact({ ...contact, taxId: e.target.value })} /></div><div className="flex flex-wrap gap-2">{!subscriptionOpen ? <Button type="submit" disabled={plansLoading || plansError || !planId || !data?.paymentProviderConfigured && (plans.find((plan) => plan._id === planId)?.priceMinorUnits ?? 0) > 0} isLoading={actions.start.isPending}>Start subscription</Button> : <><Button type="submit" variant="outline" isLoading={actions.updateContact.isPending}>Save billing contact</Button>{subscription && ['active', 'trial'].includes(subscription.status) && <Button type="button" disabled={subscription.planChangePending || plansLoading || plansError || !planId || planId === subscription.currentPlan.planId || subscription.providerCode === 'cashfree'} isLoading={actions.changePlan.isPending} onClick={() => choosePlan(planId)}>Schedule plan change</Button>}</>}</div><p className="text-xs text-muted-foreground">Card details are handled by the payment provider and are never stored here. {data?.paymentProviderConfigured ? '' : 'Online checkout is not configured; free plans and trials remain available.'}</p></form>
      </section>}
      {(message || errorMessage) && <p role={errorMessage ? 'alert' : 'status'} className={`text-sm ${errorMessage ? 'text-danger' : 'text-success'}`}>{errorMessage instanceof Error ? errorMessage.message : message}</p>}

      <section className="overflow-hidden rounded-lg border border-border bg-card"><h2 className="border-b border-border px-5 py-4 font-semibold text-card-foreground">Invoices</h2>{!data?.invoices.length ? <p className="p-5 text-sm text-muted-foreground">No billing invoices yet.</p> : <div className="divide-y divide-border">{data.invoices.map((invoice) => <div key={invoice.id} className="flex flex-wrap justify-between gap-2 px-5 py-4 text-sm"><div><p className="font-medium text-card-foreground">{invoice.invoiceNumber}</p><p className="text-xs capitalize text-muted-foreground">{invoice.status} · due {formatDate(invoice.dueAt)}</p></div><p className="font-medium text-card-foreground">{formatMinorCurrency(invoice.totalMinorUnits, invoice.currency)}{invoice.paidMinorUnits > 0 ? ` · paid ${formatMinorCurrency(invoice.paidMinorUnits, invoice.currency)}` : ''}</p></div>)}</div>}</section>
      <section className="overflow-hidden rounded-lg border border-border bg-card"><h2 className="border-b border-border px-5 py-4 font-semibold text-card-foreground">Payment history</h2>{!data?.paymentAttempts.length ? <p className="p-5 text-sm text-muted-foreground">No payment attempts recorded yet.</p> : <div className="divide-y divide-border">{data.paymentAttempts.map((attempt) => <div key={attempt.id} className="flex flex-wrap justify-between gap-2 px-5 py-4 text-sm"><div><p className="font-medium capitalize text-card-foreground">{attempt.kind} · {attempt.status}</p><p className="text-xs text-muted-foreground">{formatDate(attempt.createdAt, true)}{attempt.failureMessage ? ` · ${attempt.failureMessage}` : ''}</p></div><p className="font-medium text-card-foreground">{formatMinorCurrency(attempt.amountMinorUnits, attempt.currency)}</p></div>)}</div>}</section>
    </>}
  </div></DashboardLayout>;
}
