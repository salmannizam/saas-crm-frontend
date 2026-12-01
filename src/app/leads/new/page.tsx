'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateLead } from '@/hooks/useLeads';
import { useUsers } from '@/hooks/useUsers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const createLeadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  company: z.string().optional(),
  assignedTo: z.string().optional(),
  source: z.string().optional(),
  notes: z.string().optional(),
}).refine(data => !!data.email?.trim() || !!data.phone?.trim(), { path: ['phone'], message: 'Enter an email address or phone number' });

type CreateLeadFormData = z.infer<typeof createLeadSchema>;

export default function NewLeadPage() {
  const router = useRouter();
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const { data: workspace } = usePublicSettings();
  const { mutate: createLead, isPending, error: mutationError } = useCreateLead();
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateLeadFormData>({
    resolver: zodResolver(createLeadSchema),
  });

  const onSubmit = (data: CreateLeadFormData) => {
    createLead({ ...data, customFields }, {
      onSuccess: () => {
        router.push('/leads');
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/leads">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add {workspace?.customization?.labels.leads?.replace(/s$/i, '') || 'Lead'}</h2>
            <p className="text-muted-foreground">Create a new sales lead</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              placeholder="John Smith"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email"
              type="email"
              placeholder="john@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Phone"
              placeholder="+1 234 567 890"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Company"
              placeholder="Acme Inc"
              error={errors.company?.message}
              {...register('company')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Assigned To</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('assignedTo')}
              >
                <option value="">Unassigned</option>
                {usersData?.items?.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.firstName} {user.lastName}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Source"
              placeholder="Website, Referral, etc."
              error={errors.source?.message}
              {...register('source')}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Notes</label>
            <textarea
              rows={4}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Additional notes..."
              {...register('notes')}
            />
            {errors.notes && (
              <p className="mt-1 text-sm text-danger">{errors.notes.message}</p>
            )}
          </div>

          <CustomFieldsInput entity="leads" values={customFields} onChange={setCustomFields} />

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/leads">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create Lead
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
