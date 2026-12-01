'use client';

import Dialog from '@/components/ui/Dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateSavedFilter } from '@/hooks/useSavedFilters';
import { useState } from 'react';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { X, Bookmark } from 'lucide-react';

const saveFilterSchema = z.object({
  name: z.string().min(1, 'Filter name is required'),
});

type SaveFilterFormData = z.infer<typeof saveFilterSchema>;

interface SaveFilterDialogProps {
  module: string;
  currentFilters: Record<string, unknown>;
  onClose: () => void;
}

export default function SaveFilterDialog({ module, currentFilters, onClose }: SaveFilterDialogProps) {
  const createSavedFilter = useCreateSavedFilter();
  const [isDefault, setIsDefault] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SaveFilterFormData>({
    resolver: zodResolver(saveFilterSchema),
  });

  const onSubmit = (data: SaveFilterFormData) => {
    createSavedFilter.mutate(
      {
        name: data.name,
        module,
        filters: currentFilters,
        isDefault,
      },
      {
        onSuccess: () => onClose(),
      }
    );
  };

  return (
    <Dialog open onClose={onClose} label="Save filter">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-brand" />
            <h3 className="text-lg font-semibold text-foreground">Save Filter</h3>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close save filter" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Filter Name"
            placeholder="My saved filter..."
            error={errors.name?.message}
            {...register('name')}
          />
          <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} />Use this as my default view for this section</label>

          <div className="rounded-md bg-muted p-3">
            <p className="text-xs text-muted-foreground mb-1">Current filters:</p>
            <pre className="text-xs text-foreground overflow-auto max-h-24">
              {JSON.stringify(currentFilters, null, 2)}
            </pre>
          </div>

          {createSavedFilter.isError && <p role="alert" className="text-sm text-danger">Could not save this filter. Please try again.</p>}
          <div className="flex justify-end gap-3">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createSavedFilter.isPending}>
              Save
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
