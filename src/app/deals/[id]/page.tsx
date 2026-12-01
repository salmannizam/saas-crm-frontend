'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useRouter, useParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useDeal, useUpdateDeal } from '@/hooks/useDeals';
import { useCustomers } from '@/hooks/useCustomers';
import { useUsers } from '@/hooks/useUsers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const updateDealSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  customerId: z.string().min(1, 'Customer is required'),
  ownerId: z.string().optional(),
  stage: z.string().min(1),
  value: z.string().optional(),
  probability: z.string().optional(),
  description: z.string().optional(),
  currency: z.string(),
  expectedCloseDate: z.string().optional(),
  lostReason: z.string().optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

type UpdateDealFormData = z.infer<typeof updateDealSchema>;

export default function EditDealPage() {
  const { currency } = useWorkspaceFormat();
  const { data: workspace } = usePublicSettings();
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const stages = workspace?.customization?.dealStages || ['NEW', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'].map((key) => ({ key, label: key, outcome: key === 'WON' ? 'won' as const : key === 'LOST' ? 'lost' as const : 'open' as const }));
  const router = useRouter();
  const params = useParams();
  const dealId = params.id as string;

  const { data: deal, isLoading: dealLoading } = useDeal(dealId);
  const { mutate: updateDeal, isPending, error: mutationError } = useUpdateDeal();
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<UpdateDealFormData>({
    resolver: zodResolver(updateDealSchema),
  });

  const currentStage = useWatch({ control, name: 'stage' });

  useEffect(() => {
    if (deal) {
      reset({
        title: deal.title,
        customerId: deal.customerId,
        ownerId: deal.ownerId || '',
        stage: deal.stage,
        value: deal.value?.toString() || '',
        probability: deal.probability?.toString() || '',
        description: deal.description || '',
        currency: deal.currency || currency,
        expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : '',
        lostReason: deal.lostReason || '',
      });
    }
  }, [deal, reset, currency]);

  const onSubmit = (data: UpdateDealFormData) => {
    const payload: Record<string, unknown> = {
      title: data.title,
      customerId: data.customerId,
      stage: data.stage,
      currency: data.currency,
    };
    if (data.ownerId) payload.ownerId = data.ownerId;
    if (data.value) payload.value = parseFloat(data.value);
    if (data.probability) payload.probability = parseInt(data.probability);
    if (data.description) payload.description = data.description;
    if (data.expectedCloseDate) payload.expectedCloseDate = data.expectedCloseDate;
    if (data.lostReason) payload.lostReason = data.lostReason;
    payload.customFields = { ...deal?.customFields, ...customFields };

    updateDeal(
      { id: dealId, data: payload },
      {
        onSuccess: () => {
          router.push('/deals');
        },
      }
    );
  };

  if (dealLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!deal) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Deal not found</p>
        </div>
      </DashboardLayout>
    );
  }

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
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Deal</h2>
            <p className="text-muted-foreground">{deal.title}</p>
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

          {stages.find((stage) => stage.key === currentStage)?.outcome === 'lost' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Lost Reason</label>
              <textarea
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Why was this deal lost?"
                {...register('lostReason')}
              />
            </div>
          )}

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

          <CustomFieldsInput entity="deals" values={{ ...deal.customFields, ...customFields }} onChange={setCustomFields} />

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/deals">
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
