'use client';

import { CustomEntity } from '@/types/customization';
import { usePublicSettings } from '@/hooks/useSettings';

interface Props { entity: CustomEntity; values: Record<string, string>; onChange: (values: Record<string, string>) => void; }
export default function CustomFieldFilters({ entity, values, onChange }: Props) {
  const { data } = usePublicSettings();
  const fields = (data?.customization?.fields?.[entity] || []).filter((field) => field.visible && field.searchable).sort((a, b) => a.order - b.order);
  if (!fields.length) return null;
  return <div className="flex flex-wrap gap-3">{fields.map((field) => <label key={field.key} className="min-w-40 space-y-1 text-xs font-medium text-muted-foreground"><span>{field.label}</span>{field.type === 'checkbox' || field.type === 'dropdown' || field.type === 'multi_select' ? <select aria-label={`Filter by ${field.label}`} value={values[field.key] || ''} onChange={(event) => onChange({ ...values, [field.key]: event.target.value })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"><option value="">Any</option>{(field.type === 'checkbox' ? ['true', 'false'] : field.options || []).map((option) => <option key={String(option)} value={String(option)}>{field.type === 'checkbox' ? String(option) === 'true' ? 'Yes' : 'No' : option}</option>)}</select> : <input aria-label={`Filter by ${field.label}`} type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'} value={values[field.key] || ''} onChange={(event) => onChange({ ...values, [field.key]: event.target.value })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground" />}</label>)}</div>;
}
