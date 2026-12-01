'use client';

import { CustomEntity } from '@/types/customization';
import { usePublicSettings } from '@/hooks/useSettings';

interface Props {
  entity: CustomEntity;
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
}

export default function CustomFieldsInput({ entity, values, onChange }: Props) {
  const { data } = usePublicSettings();
  const fields = (data?.customization?.fields?.[entity] || []).filter((field) => field.visible).sort((a, b) => a.order - b.order);

  if (!fields.length) return null;
  const set = (key: string, value: unknown) => onChange({ ...values, [key]: value });
  return <section className="space-y-4 rounded-lg border border-border bg-card p-4">
    <h3 className="font-medium text-card-foreground">Additional fields</h3>
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => { const current = values[field.key] ?? field.defaultValue; return <label key={field.key} className="space-y-1.5 text-sm font-medium text-foreground">
        <span>{field.label}{field.required && <span className="ml-1 text-danger">*</span>}</span>
        {field.type === 'checkbox' ? <span className="flex h-10 items-center gap-2"><input type="checkbox" checked={current === true} onChange={(event) => set(field.key, event.target.checked)} /> Yes</span>
          : field.type === 'dropdown' || field.type === 'multi_select' ? <select required={field.required} multiple={field.type === 'multi_select'} value={field.type === 'multi_select' ? (Array.isArray(current) ? current as string[] : []) : String(current ?? '')} onChange={(event) => set(field.key, field.type === 'multi_select' ? Array.from(event.target.selectedOptions).map((option) => option.value) : event.target.value)} className="min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" >{field.type === 'dropdown' && <option value="">Select…</option>}{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select>
            : <input required={field.required} type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'} value={String(current ?? '')} onChange={(event) => set(field.key, field.type === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" />}
      </label>; })}
    </div>
  </section>;
}
