'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import SavedFilterDropdown from '@/components/filters/SavedFilterDropdown';
import SaveFilterDialog from '@/components/filters/SaveFilterDialog';
import { useAuthStore } from '@/stores/authStore';

export default function SavedViewsControl({ module, filters, onApply }: { module: string; filters: Record<string, unknown>; onApply: (filters: Record<string, unknown>) => void }) {
  const [saving, setSaving] = useState(false);
  const hasPermission = useAuthStore((state) => state.hasPermission);
  const canView = hasPermission('saved_filter.view');
  const canCreate = hasPermission('saved_filter.create');
  if (!canView && !canCreate) return null;
  return <div className="flex items-center gap-2">
    {canView && <SavedFilterDropdown module={module} onApplyFilter={onApply} />}
    {canCreate && <Button type="button" variant="outline" size="sm" onClick={() => setSaving(true)}>Save view</Button>}
    {saving && <SaveFilterDialog module={module} currentFilters={filters} onClose={() => setSaving(false)} />}
  </div>;
}
