'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateDeal } from '@/hooks/useDeals';
import { useCustomers } from '@/hooks/useCustomers';
import { useUsers } from '@/hooks/useUsers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const createDealSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  customerId: z.string().min(1, 'Customer is required'),
  ownerId: z.string().optional(),
  stage: z.string().min(1),
  value: z.string().optional(),
  probability: z.string().optional(),
  description: z.string().optional(),
  currency: z.string(),
  expectedCloseDate: z.string().optional(),
});

type CreateDealFormData = z.infer<typeof createDealSchema>;

export default function NewDealPage() {
  const { currency } = useWorkspaceFormat();
  const { data: workspace } = usePublicSettings();
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const dealLabel = workspace?.customization?.labels.deals || 'Deals';
  const stages = workspace?.customization?.dealStages || ['NEW', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'].map((key) => ({ key, label: key, outcome: key === 'WON' ? 'won' as const : key === 'LOST' ? 'lost' as const : 'open' as const }));
  const router = useRouter();
  const { mutate: createDeal, isPending, error: mutationError } = useCreateDeal();
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, dirtyFields },
  } = useForm({
    resolver: zodResolver(createDealSchema),
    defaultValues: {
      title: '',
      customerId: '',
      ownerId: '',
      stage: 'NEW' as const,
      value: '',
      probability: '',
      description: '',
      currency: currency,
      expectedCloseDate: '',
    },
  });

  useEffect(() => { if (!dirtyFields.currency) setValue('currency', currency); }, [currency, dirtyFields.currency, setValue]);

  const onSubmit = (data: CreateDealFormData) => {
    createDeal({
      ...data,
      customFields,
      value: data.value ? parseFloat(data.value) : undefined,
      probability: data.probability ? parseInt(data.probability) : undefined,
    }, {
      onSuccess: () => {
        router.push('/deals');
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/deals">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add {dealLabel.replace(/ies$/i, 'y').replace(/s$/i, '')}</h2>
            <p className="text-muted-foreground">Create a new sales deal</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <Input
            label="Title"
            placeholder="Enterprise Software License"
            error={errors.title?.message}
            {...register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Customer</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('customerId')}
              >
                <option value="">Select customer</option>
                {customersData?.items.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name}
                  </option>
                ))}
              </select>
              {errors.customerId && (
                <p className="mt-1 text-sm text-danger">{errors.customerId.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Owner</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('ownerId')}
              >
                <option value="">Unassigned</option>
                {usersData?.items.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.firstName} {user.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Stage</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('stage')}
              >
                {stages.map((stage) => <option key={stage.key} value={stage.key}>{stage.label}</option>)}
              </select>
            </div>
            <Input
              label="Value"
              type="number"
              placeholder="10000"
              error={errors.value?.message}
              {...register('value')}
            />
            <Input
              label="Probability %"
              type="number"
              min={0}
              max={100}
              placeholder="50"
              error={errors.probability?.message}
              {...register('probability')}
            />
          </div>

          <CustomFieldsInput entity="deals" values={customFields} onChange={setCustomFields} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Currency</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('currency')}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Expected Close Date</label>
              <input
                type="date"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('expectedCloseDate')}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Description</label>
            <textarea
              rows={4}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Deal description..."
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-sm text-danger">{errors.description.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/deals">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create Deal
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
