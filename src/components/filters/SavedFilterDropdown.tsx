'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSavedFilters, useDeleteSavedFilter, useUpdateSavedFilter } from '@/hooks/useSavedFilters';
import Button from '@/components/ui/Button';
import { Bookmark, Trash2, ChevronDown, Star } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

interface SavedFilterDropdownProps {
  module: string;
  onApplyFilter: (filters: Record<string, unknown>) => void;
}

export default function SavedFilterDropdown({ module, onApplyFilter }: SavedFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const { data: filters } = useSavedFilters({ module });
  const deleteFilter = useDeleteSavedFilter();
  const updateFilter = useUpdateSavedFilter();
  const userId = useAuthStore((state) => state.user?._id);
  const appliedDefault = useRef('');

  const moduleFilters = useMemo(() => filters?.filter((f) => f.module === module) || [], [filters, module]);
  useEffect(() => {
    if (!filters || !userId) return;
    const key = `${module}:${userId}`;
    if (appliedDefault.current === key) return;
    appliedDefault.current = key;
    const defaultView = moduleFilters.find((filter) => filter.isDefault && (typeof filter.createdBy === 'string' ? filter.createdBy : filter.createdBy?._id) === userId);
    if (defaultView) onApplyFilter(defaultView.filters);
  }, [filters, module, moduleFilters, onApplyFilter, userId]);

  if (moduleFilters.length === 0) return null;

  return (
    <div className="relative">
      <Button variant="outline" size="sm" onClick={() => setOpen(!open)}>
        <Bookmark className="mr-1 h-4 w-4" />
        Saved
        <ChevronDown className="ml-1 h-3 w-3" />
      </Button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-56 rounded-lg border border-border bg-card shadow-lg z-50">
          <div className="py-1">
            {moduleFilters.map((filter) => (
              <div
                key={filter.id}
                className="flex items-center justify-between px-3 py-2 hover:bg-accent/50 cursor-pointer"
              >
                <button
                  className="flex-1 text-left text-sm text-foreground"
                  onClick={() => {
                    onApplyFilter(filter.filters);
                    setOpen(false);
                  }}
                >
                  {filter.name}
                </button>
                <button type="button" title={filter.isDefault ? 'Default view' : 'Set as default view'} aria-label={filter.isDefault ? `${filter.name} is your default view` : `Set ${filter.name} as your default view`} onClick={() => updateFilter.mutate({ id: filter.id, data: { isDefault: !filter.isDefault } })} className="rounded p-1 hover:bg-accent/50"><Star className={`h-3 w-3 ${filter.isDefault ? 'fill-primary text-primary' : 'text-muted-foreground'}`} /></button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm('Delete this saved filter?')) {
                      deleteFilter.mutate(filter.id);
                    }
                  }}
                  className="rounded p-1 hover:bg-danger/10"
                >
                  <Trash2 className="h-3 w-3 text-danger" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
