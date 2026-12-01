'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { dateTimeToUtc, localDateTime } from '@/lib/workspace-format';

import { useRouter, useParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useFollowUp, useUpdateFollowUp } from '@/hooks/useFollowUps';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const updateFollowUpSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  notes: z.string().optional(),
  followUpDate: z.string().min(1, 'Follow-up date is required'),
  status: z.enum(['PENDING', 'COMPLETED', 'MISSED'] as const),
  assignedTo: z.string().optional(),
  entityId: z.string().optional(),
  entityType: z.string().optional(),
});

type UpdateFollowUpFormData = z.infer<typeof updateFollowUpSchema>;

export default function EditFollowUpPage() {
  const { timezone } = useWorkspaceFormat();
  const router = useRouter();
  const params = useParams();
  const followUpId = params.id as string;

  const { data: followUp, isLoading: followUpLoading } = useFollowUp(followUpId);
  const { mutate: updateFollowUp, isPending, error: mutationError } = useUpdateFollowUp();
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });
  const { data: leadsData } = useLeads({ limit: 100 });
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: dealsData } = useDeals({ limit: 100 });

  const {
    register,
    setError,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<UpdateFollowUpFormData>({
    resolver: zodResolver(updateFollowUpSchema),
  });

  const entityType = useWatch({ control, name: 'entityType' });

  useEffect(() => {
    if (followUp) {
      reset({
        title: followUp.title,
        notes: followUp.notes || '',
        followUpDate: followUp.followUpDate ? localDateTime(followUp.followUpDate, timezone).slice(0, 16) : '',
        status: followUp.status,
        assignedTo: followUp.assignedTo || '',
        entityId: followUp.entityId || '',
        entityType: followUp.entityType || '',
      });
    }
  }, [followUp, reset, timezone]);

  const onSubmit = (data: UpdateFollowUpFormData) => {
    try {
      if (data.followUpDate) data.followUpDate = dateTimeToUtc(data.followUpDate, timezone);

    updateFollowUp(
      { id: followUpId, data },
      {
        onSuccess: () => {
          router.push('/follow-ups');
        },
      }
    );
    } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'Invalid date or time' });
    }
  };

  if (followUpLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!followUp) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Follow-up not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/follow-ups">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Follow-up</h2>
            <p className="text-muted-foreground">{followUp.title}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          {errors.root && <p role="alert" className="text-danger">{errors.root.message}</p>}
          <p className="text-xs text-muted-foreground">Times use {timezone}. Reminders appear in the notification center.</p>
          <Input
            label="Title"
            placeholder="Call back the client"
            error={errors.title?.message}
            {...register('title')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Notes</label>
            <textarea
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Follow-up details..."
              {...register('notes')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Follow-up Date</label>
              <input
                type="datetime-local"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('followUpDate')}
              />
              {errors.followUpDate && (
                <p className="mt-1 text-sm text-danger">{errors.followUpDate.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Status</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('status')}
              >
                <option value="PENDING">PENDING</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="MISSED">MISSED</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Assigned To</label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('assignedTo')}
            >
              <option value="">Unassigned</option>
              {usersData?.items.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.firstName} {user.lastName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Related Entity Type</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('entityType')}
              >
                <option value="">None</option>
                <option value="lead">Lead</option>
                <option value="customer">Customer</option>
                <option value="deal">Deal</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Related Entity</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('entityId')}
              >
                <option value="">Select entity</option>
                {entityType === 'lead' && leadsData?.items.map((lead) => (
                  <option key={lead._id} value={lead._id}>{lead.name}</option>
                ))}
                {entityType === 'customer' && customersData?.items.map((customer) => (
                  <option key={customer._id} value={customer._id}>{customer.name}</option>
                ))}
                {entityType === 'deal' && dealsData?.items.map((deal) => (
                  <option key={deal._id} value={deal._id}>{deal.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/follow-ups">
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