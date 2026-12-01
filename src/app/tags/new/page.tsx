'use client';

import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateTag } from '@/hooks/useTags';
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

const createTagSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  color: z.string().optional(),
  modules: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

type CreateTagFormData = z.infer<typeof createTagSchema>;

export default function NewTagPage() {
  const router = useRouter();
  const { mutate: createTag, isPending, error: mutationError } = useCreateTag();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<CreateTagFormData>({
    resolver: zodResolver(createTagSchema),
    defaultValues: {
      modules: [],
      isActive: true,
    },
  });

  const selectedModules = useWatch({ control, name: 'modules' }) || [];

  const toggleModule = (module: string) => {
    const current = selectedModules;
    if (current.includes(module)) {
      setValue('modules', current.filter((m) => m !== module));
    } else {
      setValue('modules', [...current, module]);
    }
  };

  const onSubmit = (data: CreateTagFormData) => {
    createTag(data, {
      onSuccess: () => {
        router.push('/tags');
      },
    });
  };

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
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add Tag</h2>
            <p className="text-muted-foreground">Create a new tag</p>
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
              Create Tag
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}