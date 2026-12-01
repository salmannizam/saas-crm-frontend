'use client';

import { useMemo, useState } from 'react';
import Button from '@/components/ui/Button';
import { Columns3 } from 'lucide-react';

export type TableColumn = { key: string; label: string; sortable?: boolean };
export default function TablePreferences({ tableClass, columns, hidden, onHiddenChange }: { tableClass: string; columns: TableColumn[]; hidden: string[]; onHiddenChange: (hidden: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const safeHidden = useMemo(() => hidden.filter((key) => columns.some((column) => column.key === key)), [columns, hidden]);
  const css = safeHidden.map((key) => `.${tableClass} [data-column="${key}"]{display:none!important}`).join('\n');
  return <><style>{css}</style><div className="relative"><Button type="button" variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((value) => !value)}><Columns3 className="mr-2 h-4 w-4" />Columns</Button>{open && <div className="absolute right-0 z-40 mt-2 w-56 rounded-lg border border-border bg-card p-3 shadow-lg"><p className="mb-2 text-xs font-semibold text-muted-foreground">Show columns</p>{columns.map((column) => <label key={column.key} className="flex items-center gap-2 py-1.5 text-sm"><input type="checkbox" checked={!safeHidden.includes(column.key)} onChange={(event) => onHiddenChange(event.target.checked ? safeHidden.filter((item) => item !== column.key) : [...safeHidden, column.key])} />{column.label}</label>)}</div>}</div></>;
}
