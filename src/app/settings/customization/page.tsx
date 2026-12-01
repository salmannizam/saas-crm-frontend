'use client';

import { BUSINESS_TYPE_OPTIONS } from '@/types/customization';

import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { usePublicSettings } from '@/hooks/useSettings';
import { CustomEntity, CustomField, CustomFieldType, EntityStatus, WorkspaceCustomization } from '@/types/customization';
import { MODULES } from '@/lib/permissions';
import { ModuleCode } from '@/types/settings';
import api, { getApiError } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';

const ENTITIES: CustomEntity[] = ['leads', 'customers', 'contacts', 'deals'];
const LABELS: Record<CustomEntity, string> = { leads: 'Leads', customers: 'Customers', contacts: 'Contacts', deals: 'Deals' };
const TYPES: CustomFieldType[] = ['text', 'number', 'date', 'dropdown', 'multi_select', 'checkbox'];
const CORE_MODULES = new Set(['DASHBOARD', 'COMPANY', 'SETTINGS']);

export default function CompanyCustomizationPage() {
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission('settings.update');
  const { data: workspace } = usePublicSettings();
  const queryClient = useQueryClient();
  const [config, setConfig] = useState<WorkspaceCustomization | null>(null);
  const [entity, setEntity] = useState<CustomEntity>('leads');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const modules = useMemo(() => MODULES.filter((key): key is ModuleCode => !CORE_MODULES.has(key) && (!!workspace?.modules?.[key] || !!config?.hiddenModules.includes(key))), [workspace, config]);

  useEffect(() => {
    let active = true;
    api.get('/settings/customization').then((current) => {
      if (!active) return;
      setConfig(current.data.data);
    }).catch((reason) => { if (active) setError(getApiError(reason, 'Could not load company customization.').message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const save = async () => {
    if (!config || !canUpdate || saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await api.put('/settings/customization', config);
      setConfig(response.data.data);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['settings', 'public'] }), queryClient.invalidateQueries({ queryKey: ['catalog', 'plans'] }), queryClient.invalidateQueries({ queryKey: ['audit-logs'] })]);
      setNotice('Company customization saved. Existing records were preserved.');
    } catch (reason) { setError(getApiError(reason, 'Could not save customization.').message); }
    finally { setSaving(false); }
  };

  const setEntityField = (key: keyof WorkspaceCustomization, value: unknown) => setConfig((current) => current ? { ...current, [key]: value } : current);
  const updateStatuses = (key: 'leadStatuses' | 'dealStages', items: EntityStatus[]) => setEntityField(key, items);
  const updateField = (index: number, changes: Partial<CustomField>) => setConfig((current) => current ? ({ ...current, fields: { ...current.fields, [entity]: current.fields[entity].map((field, i) => i === index ? { ...field, ...changes } : field) } }) : current);
  const addField = () => setConfig((current) => current ? ({ ...current, fields: { ...current.fields, [entity]: [...current.fields[entity], { key: `custom_${entity.slice(0, -1)}_${Date.now().toString(36)}`, label: 'New field', type: 'text', options: [], visible: true, required: false, searchable: true, order: current.fields[entity].length }] } }) : current);
  const reorderField = (index: number, direction: -1 | 1) => {
    if (!config) return;
    const rows = [...config.fields[entity]];
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    setConfig({ ...config, fields: { ...config.fields, [entity]: rows.map((field, order) => ({ ...field, order })) } });
  };
  const addStatus = (key: 'leadStatuses' | 'dealStages') => {
    const current = config?.[key] || [];
    const base = key === 'leadStatuses' ? 'NEW_STATUS' : 'NEW_STAGE';
    let name = base; let n = 2;
    while (current.some((item) => item.key === name)) name = `${base}_${n++}`;
    updateStatuses(key, [...current, { key: name, label: 'New stage', outcome: 'open' }]);
  };

  if (loading) return <DashboardLayout><p role="status">Loading company customization…</p></DashboardLayout>;
  if (error && !config) return <DashboardLayout><p role="alert" className="text-danger">{error}</p><Button onClick={() => location.reload()}>Retry</Button></DashboardLayout>;
  if (!config) return null;

  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-6">
    <header><p className="text-sm text-muted-foreground">Company settings</p><h1 className="text-2xl font-semibold text-foreground">Customize your CRM</h1><p className="mt-1 text-sm text-muted-foreground">Choose the terms, fields, stages, and modules your team uses. Updates do not delete or rename existing record values.</p></header>
    {error && <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{error}</p>}{notice && <p role="status" className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-success">{notice}</p>}
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div><h2 className="font-semibold">Industry preset and names</h2><p className="text-sm text-muted-foreground">Changing industry preserves your names, fields and stages. Switching requires current and scheduled plans to support both industries, with no pending billing operation. Complete or cancel open appointments/site visits before leaving their industry. Industry-specific records remain stored; their screens require the matching industry.</p></div>
      <label className="block max-w-sm space-y-1 text-sm font-medium">Business type<select disabled={!canUpdate} value={config.businessType} onChange={(event) => setConfig({ ...config, businessType: event.target.value as WorkspaceCustomization['businessType'] })} className="h-10 w-full rounded-md border border-input bg-background px-3 font-normal">{BUSINESS_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{ENTITIES.map((item) => <label key={item} className="space-y-1 text-sm font-medium">{LABELS[item]} display name<input disabled={!canUpdate} maxLength={40} value={config.labels[item]} onChange={(event) => setConfig({ ...config, labels: { ...config.labels, [item]: event.target.value } })} className="h-10 w-full rounded-md border border-input bg-background px-3 font-normal" /></label>)}</div>
    </section>

    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div><h2 className="font-semibold">Custom fields</h2><p className="text-sm text-muted-foreground">Field keys stay stable so renaming a label does not affect saved data. Hidden fields and their values remain stored.</p></div>
      <div className="flex flex-wrap gap-2">{ENTITIES.map((item) => <Button key={item} type="button" size="sm" variant={entity === item ? 'default' : 'outline'} onClick={() => setEntity(item)}>{config.labels[item] || LABELS[item]}</Button>)}</div>
      <div className="space-y-3">{config.fields[entity].map((field, index) => <article key={field.key} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="space-y-1 text-xs text-muted-foreground">Display name<input disabled={!canUpdate} value={field.label} maxLength={80} onChange={(event) => updateField(index, { label: event.target.value })} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground" /></label>
        <label className="space-y-1 text-xs text-muted-foreground">Type<select disabled={!canUpdate} value={field.type} onChange={(event) => updateField(index, { type: event.target.value as CustomFieldType, options: ['dropdown', 'multi_select'].includes(event.target.value) ? field.options?.length ? field.options : ['Option 1'] : [] })} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground">{TYPES.map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}</select></label>
        {['dropdown', 'multi_select'].includes(field.type) && <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2">Options, separated by commas<input disabled={!canUpdate} value={field.options?.join(', ') || ''} onChange={(event) => updateField(index, { options: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground" /></label>}
        <label className="space-y-1 text-xs text-muted-foreground">Default value{field.type === 'checkbox' ? <span className="flex h-9 items-center gap-2 text-sm text-foreground"><input type="checkbox" disabled={!canUpdate} checked={field.defaultValue === true} onChange={(event) => updateField(index, { defaultValue: event.target.checked })} /> Checked by default</span> : field.type === 'dropdown' ? <select disabled={!canUpdate} value={String(field.defaultValue ?? '')} onChange={(event) => updateField(index, { defaultValue: event.target.value || undefined })} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground"><option value="">No default</option>{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select> : field.type === 'multi_select' ? <select disabled={!canUpdate} multiple value={Array.isArray(field.defaultValue) ? field.defaultValue as string[] : []} onChange={(event) => updateField(index, { defaultValue: Array.from(event.target.selectedOptions).map((option) => option.value) })} className="min-h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground">{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select> : <input disabled={!canUpdate} type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'} value={String(field.defaultValue ?? '')} onChange={(event) => updateField(index, { defaultValue: event.target.value === '' ? undefined : field.type === 'number' ? Number(event.target.value) : event.target.value })} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground" />}</label>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:col-span-2 xl:col-span-5">{([['visible', 'Visible on forms'], ['required', 'Required'], ['searchable', 'Search and filter']] as const).map(([key, label]) => <label key={key} className="flex items-center gap-1.5"><input type="checkbox" disabled={!canUpdate} checked={field[key]} onChange={(event) => updateField(index, { [key]: event.target.checked })} />{label}</label>)}<label className="ml-auto flex items-center gap-1">Order<input type="number" min={0} disabled={!canUpdate} value={field.order} onChange={(event) => updateField(index, { order: Number(event.target.value) })} className="w-16 rounded border border-input bg-background px-2 py-1" /></label><button type="button" disabled={!canUpdate || index === 0} onClick={() => reorderField(index, -1)} className="text-primary disabled:opacity-40">Move up</button><button type="button" disabled={!canUpdate || index === config.fields[entity].length - 1} onClick={() => reorderField(index, 1)} className="text-primary disabled:opacity-40">Move down</button></div>
        <p className="font-mono text-[11px] text-muted-foreground sm:col-span-2 xl:col-span-5">Stable key: {field.key}</p>
      </article>)}{!config.fields[entity].length && <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">No custom fields for {config.labels[entity].toLowerCase()} yet.</p>}</div>
      <Button type="button" variant="outline" disabled={!canUpdate || config.fields[entity].length >= 50} onClick={addField}>Add custom field</Button>
    </section>

    <section className="grid gap-5 lg:grid-cols-2">{([['leadStatuses', 'Lead statuses'], ['dealStages', 'Deal pipeline']] as const).map(([key, title]) => <div key={key} className="space-y-3 rounded-xl border border-border bg-card p-5"><div><h2 className="font-semibold">{title}</h2><p className="text-sm text-muted-foreground">Existing stage outcomes stay fixed to preserve reporting. Add a new stage for a different outcome.</p></div>{config[key].map((status, index) => <div key={status.key} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><label className="space-y-1 text-xs text-muted-foreground">Display name<input disabled={!canUpdate} value={status.label} onChange={(event) => updateStatuses(key, config[key].map((item, i) => i === index ? { ...item, label: event.target.value } : item))} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground" /></label><label className="space-y-1 text-xs text-muted-foreground">Reporting outcome<select disabled={!canUpdate} value={status.outcome} onChange={(event) => updateStatuses(key, config[key].map((item, i) => i === index ? { ...item, outcome: event.target.value as EntityStatus['outcome'] } : item))} className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground"><option value="open">Open</option><option value="won">Won</option><option value="lost">Lost</option></select></label><div className="flex items-end gap-1"><button type="button" disabled={!canUpdate || index === 0} onClick={() => { const list=[...config[key]]; [list[index-1],list[index]]=[list[index],list[index-1]]; updateStatuses(key,list); }} className="rounded border px-2 py-2 text-xs disabled:opacity-40" aria-label="Move stage up">↑</button><button type="button" disabled={!canUpdate || index === config[key].length-1} onClick={() => { const list=[...config[key]]; [list[index+1],list[index]]=[list[index],list[index+1]]; updateStatuses(key,list); }} className="rounded border px-2 py-2 text-xs disabled:opacity-40" aria-label="Move stage down">↓</button><span className="pb-2 font-mono text-[10px] text-muted-foreground">{status.key}</span></div></div>)}<Button type="button" size="sm" variant="outline" disabled={!canUpdate || config[key].length >= 20} onClick={() => addStatus(key)}>Add stage</Button></div>)}</section>

    <section className="space-y-3 rounded-xl border border-border bg-card p-5"><div><h2 className="font-semibold">Visible modules</h2><p className="text-sm text-muted-foreground">Modules outside the active subscription are unavailable. Company settings and company access remain available.</p></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{modules.map((module) => <label key={module} className="flex items-center gap-2 rounded border border-border p-3 text-sm"><input type="checkbox" disabled={!canUpdate} checked={!config.hiddenModules.includes(module)} onChange={(event) => setConfig({ ...config, hiddenModules: event.target.checked ? config.hiddenModules.filter((item) => item !== module) : [...config.hiddenModules, module] })} />{module.toLowerCase().replaceAll('_', ' ')}</label>)}</div></section>
    <div className="flex justify-end"><Button disabled={!canUpdate || saving} isLoading={saving} onClick={save}>Save customization</Button></div>
  </main></DashboardLayout>;
}
