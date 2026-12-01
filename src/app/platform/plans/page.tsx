'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api, { getApiError } from '@/lib/api';
import { BUSINESS_TYPE_OPTIONS, type BusinessType } from '@/types/customization';
import PlatformLayout from '@/components/platform/PlatformLayout';

type Entitlement = { key: string; type: 'feature' | 'limit' | 'usage'; value: boolean | number };
type Definition = Omit<Entitlement, 'value'> & { description: string; unit?: string };
const industryOptions = BUSINESS_TYPE_OPTIONS;
type Plan = { eligibleBusinessTypes?: BusinessType[]; _id: string; productCode: string; code: string; name: string; version: number; currency: string; priceMinorUnits: number; billingInterval: string; status: string; trialPolicy: { enabled: boolean; days: number }; entitlements: Entitlement[] };
const initialDraft = { productCode: 'CRM', code: '', name: '', version: '1', currency: 'INR', price: '', billingInterval: 'monthly', trialDays: '0' };
function currencyScale(currency: string) {
  try { return 10 ** (new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2); }
  catch { return 100; }
}

export default function PlatformPlansPage() {
  const client = useQueryClient();
  const [draft, setDraft] = useState(initialDraft);
  const [features, setFeatures] = useState<Record<string, boolean>>({ 'crm.core': true, 'crm.dashboard': true });
  const [limits, setLimits] = useState<Record<string, string>>({});
  const [eligibleBusinessTypes, setEligibleBusinessTypes] = useState<BusinessType[]>([]);
  const [error, setError] = useState('');
  const plans = useQuery<Plan[]>({ queryKey: ['platform', 'plans'], queryFn: async () => (await api.get('/platform/plans')).data.data });
  const definitions = useQuery<Definition[]>({ queryKey: ['catalog', 'entitlements'], queryFn: async () => (await api.get('/catalog/entitlements')).data.data });
  const visibleDefinitions = (definitions.data || []).filter((item) => item.type !== 'feature' || item.key.startsWith(`${draft.productCode.toLowerCase()}.`));
  const showError = (e: unknown) => setError(getApiError(e).message);
  const create = useMutation({ mutationFn: (body: object) => api.post('/platform/plans', body), onSuccess: () => { setError(''); client.invalidateQueries({ queryKey: ['platform', 'plans'] }); }, onError: showError });
  const transition = useMutation({ mutationFn: ({ id, action }: { id: string; action: string }) => api.post(`/platform/plans/${id}/${action}`), onSuccess: () => { setError(''); client.invalidateQueries({ queryKey: ['platform', 'plans'] }); }, onError: showError });

  function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (create.isPending) return;
    if (!eligibleBusinessTypes.length) { setError('Select at least one eligible industry.'); return; }
    const entitlements: Entitlement[] = visibleDefinitions.flatMap((definition): Entitlement[] => {
      if (definition.type === 'feature') return [{ key: definition.key, type: definition.type, value: features[definition.key] === true }];
      const value = limits[definition.key];
      return value === undefined || value === '' ? [] : [{ key: definition.key, type: definition.type, value: Number(value) }];
    });
    create.mutate({ eligibleBusinessTypes, productCode: draft.productCode, code: draft.code.trim(), name: draft.name.trim(), version: Number(draft.version), currency: draft.currency.toUpperCase(), priceMinorUnits: Math.round(Number(draft.price) * currencyScale(draft.currency)), billingInterval: draft.billingInterval, trialPolicy: { enabled: Number(draft.trialDays) > 0, days: Number(draft.trialDays) }, entitlements });
  }
  function copy(plan: Plan) {
    setError('');
    setEligibleBusinessTypes([...(plan.eligibleBusinessTypes || [])]);
    setDraft({ productCode: plan.productCode, code: plan.code, name: plan.name, version: String(Math.max(...(plans.data || []).filter((p) => p.code === plan.code && p.productCode === plan.productCode).map((p) => p.version)) + 1), currency: plan.currency, price: String(plan.priceMinorUnits / currencyScale(plan.currency)), billingInterval: plan.billingInterval, trialDays: String(plan.trialPolicy.enabled ? plan.trialPolicy.days : 0) });
    setFeatures(Object.fromEntries(plan.entitlements.filter((e) => e.type === 'feature').map((e) => [e.key, e.value === true])));
    setLimits(Object.fromEntries(plan.entitlements.filter((e) => e.type !== 'feature').map((e) => [e.key, String(e.value)])));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const inputClass = 'w-full rounded-md border border-border bg-background px-3 py-2';
  return <PlatformLayout><div className="mx-auto max-w-6xl space-y-5">
    <div><h1 className="text-2xl font-semibold">Subscription plans</h1><p className="text-sm text-muted-foreground">Set pricing, free trial days, included services and company limits. New versions preserve existing subscribers’ agreed terms.</p></div>
    <form onSubmit={submit} className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
      <h2 className="font-semibold sm:col-span-2 lg:col-span-4">Create a plan version</h2>
      {(['productCode', 'code', 'name', 'version', 'currency', 'price', 'trialDays'] as const).map((key) => <label key={key} className="space-y-1 text-sm"><span>{{ productCode: 'Product code', code: 'Plan code', name: 'Plan name', version: 'Version', currency: 'Currency', price: 'Price', trialDays: 'Trial days (0 = no trial)' }[key]}</span><input required value={draft[key]} type={['version', 'price', 'trialDays'].includes(key) ? 'number' : 'text'} min={key === 'version' ? 1 : 0} max={key === 'trialDays' ? 365 : undefined} step={key === 'price' ? 1 / currencyScale(draft.currency) : 1} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className={inputClass} /></label>)}
      <label className="space-y-1 text-sm"><span>Billing interval</span><select value={draft.billingInterval} onChange={(e) => setDraft({ ...draft, billingInterval: e.target.value, trialDays: e.target.value === 'one_time' ? '0' : draft.trialDays })} className={inputClass}><option value="monthly">Monthly</option><option value="yearly">Yearly</option><option value="one_time">One time</option></select></label>
      <fieldset disabled={create.isPending} className="sm:col-span-2 lg:col-span-4"><legend className="mb-2 font-medium">Eligible industries</legend><p className="mb-3 text-xs text-muted-foreground">Select every industry this plan is intended for. General business is a specific industry, not all industries. Hospital Administration covers scheduling and follow-ups. Call Center CRM covers enquiry assignment and callbacks; clinical records, telephony and dialers are not included.</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{industryOptions.map((option) => <label key={option.value} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={eligibleBusinessTypes.includes(option.value)} onChange={(event) => setEligibleBusinessTypes((current) => event.target.checked ? [...current, option.value] : current.filter((value) => value !== option.value))} />{option.label}</label>)}</div></fieldset>
      <fieldset className="sm:col-span-2 lg:col-span-4"><legend className="mb-3 font-medium">Included services</legend><div className="grid gap-3 sm:grid-cols-3">{visibleDefinitions.filter((d) => d.type === 'feature').map((d) => <label className="flex items-center gap-2 text-sm" key={d.key}><input type="checkbox" checked={features[d.key] === true} onChange={(e) => setFeatures({ ...features, [d.key]: e.target.checked })} />{d.description}</label>)}</div></fieldset>
      <fieldset className="sm:col-span-2 lg:col-span-4"><legend className="mb-2 font-medium">Limits per company</legend><p className="mb-3 text-xs text-muted-foreground">Leave a limit blank for unlimited. Seats include the owner and pending invitations. Storage is entered in bytes.</p><div className="grid gap-3 sm:grid-cols-3">{visibleDefinitions.filter((d) => d.type !== 'feature').map((d) => <label className="space-y-1 text-sm" key={d.key}><span>{d.description}</span><input type="number" min={0} step={1} placeholder="Unlimited" value={limits[d.key] || ''} onChange={(e) => setLimits({ ...limits, [d.key]: e.target.value })} className={inputClass} /></label>)}</div></fieldset>
      <button disabled={create.isPending || !definitions.data} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">{create.isPending ? 'Saving…' : 'Save draft'}</button>
      {(error || definitions.isError) && <p role="alert" className="text-sm text-danger sm:col-span-2 lg:col-span-4">{error || 'Could not load plan options.'}</p>}
    </form>
    <div className="overflow-x-auto rounded-xl border border-border bg-card"><div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-left text-sm"><thead><tr><th className="p-3">Plan</th><th className="p-3">Industries</th><th className="p-3">Price</th><th className="p-3">Trial</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{(plans.data || []).map((plan) => <tr key={plan._id} className="border-t border-border"><td className="p-3">{plan.name} · v{plan.version}<p className="text-xs text-muted-foreground">{plan.productCode} / {plan.code}</p></td><td className="p-3">{plan.eligibleBusinessTypes?.length ? plan.eligibleBusinessTypes.map((value) => industryOptions.find((option) => option.value === value)?.label || value).join(', ') : 'Not configured — create next version'}</td><td className="p-3">{plan.currency} {plan.priceMinorUnits / currencyScale(plan.currency)} / {plan.billingInterval}</td><td className="p-3">{plan.trialPolicy.enabled ? `${plan.trialPolicy.days} days` : 'None'}</td><td className="p-3">{plan.status}</td><td className="space-x-3 p-3"><button onClick={() => copy(plan)} className="text-brand">Create next version</button>{plan.status !== 'retired' && <button disabled={transition.isPending || (plan.status === 'draft' && !plan.eligibleBusinessTypes?.length)} onClick={() => transition.mutate({ id: plan._id, action: plan.status === 'draft' ? 'publish' : 'retire' })} className="text-brand">{plan.status === 'draft' ? 'Publish' : 'Retire'}</button>}</td></tr>)}</tbody></table></div>{plans.isError && <p role="alert" className="p-4 text-danger">Unable to load plans. Platform billing access is required.</p>}</div>
  </div></PlatformLayout>;
}
