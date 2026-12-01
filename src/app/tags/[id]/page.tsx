'use client';

import { useRouter, useParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useTag, useUpdateTag } from '@/hooks/useTags';
import { z } from 'zod';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const MODULE_OPTIONS = [
  'DASHBOARD', 'USERS', 'ROLES', 'LEADS', 'CUSTOMERS', 'CONTACTS',
  'DEALS', 'TASKS', 'FOLLOWUPS', 'NOTES', 'FILES', 'QUOTATIONS',
  'INVOICES', 'ACTIVITIES', 'NOTIFICATIONS', 'REPORTS', 'COMMENTS',
  'INTEGRATIONS', 'SAVED_FILTERS', 'TAGS', 'AUDIT_LOGS', 'COMPANY', 'SETTINGS', 'EMAILS'
];

const updateTagSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  color: z.string().optional(),
  modules: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

type UpdateTagFormData = z.infer<typeof updateTagSchema>;

export default function EditTagPage() {
  const router = useRouter();
  const params = useParams();
  const tagId = params.id as string;

  const { data: tag, isLoading: tagLoading } = useTag(tagId);
  const { mutate: updateTag, isPending, error: mutationError } = useUpdateTag();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<UpdateTagFormData>({
    resolver: zodResolver(updateTagSchema),
  });

  const selectedModules = useWatch({ control, name: 'modules' }) || [];

  useEffect(() => {
    if (tag) {
      reset({
        name: tag.name,
        color: tag.color || '',
        modules: tag.modules || [],
        isActive: tag.isActive,
      });
    }
  }, [tag, reset]);

  const toggleModule = (module: string) => {
    const current = selectedModules;
    if (current.includes(module)) {
      setValue('modules', current.filter((m) => m !== module));
    } else {
      setValue('modules', [...current, module]);
    }
  };

  const onSubmit = (data: UpdateTagFormData) => {
    updateTag(
      { id: tagId, data },
      {
        onSuccess: () => {
          router.push('/tags');
        },
      }
    );
  };

  if (tagLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!tag) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Tag not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/tags">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Tag</h2>
            <p className="text-muted-foreground">{tag.name}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              placeholder="VIP Customer"
              error={errors.name?.message}
              {...register('name')}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  className="h-10 w-10 rounded-md border border-input cursor-pointer"
                  {...register('color')}
                />
                <Input
                  placeholder="#3b82f6"
                  className="flex-1"
                  {...register('color')}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Modules</label>
            <div className="flex flex-wrap gap-2">
              {MODULE_OPTIONS.map((module) => (
                <button
                  key={module}
                  type="button"
                  onClick={() => toggleModule(module)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedModules.includes(module)
                      ? 'border-primary bg-primary/10 text-brand'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {module}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              className="h-4 w-4 rounded border-border"
              {...register('isActive')}
            />
            <label htmlFor="isActive" className="text-sm text-foreground">Active</label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/tags">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Save Changes
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}