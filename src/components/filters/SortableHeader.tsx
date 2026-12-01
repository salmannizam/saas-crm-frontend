'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export default function SortableHeader({ label, column, dataColumn = column, sortBy, sortOrder, onSort, className = '' }: { label: string; column: string; dataColumn?: string; sortBy: string; sortOrder: 'asc' | 'desc'; onSort: (column: string) => void; className?: string }) {
  const active = sortBy === column;
  return <th data-column={dataColumn} className={className}><button type="button" onClick={() => onSort(column)} className="inline-flex items-center gap-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{label}{active ? sortOrder === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}</button></th>;
}
