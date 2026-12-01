'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { dateTimeToUtc } from '@/lib/workspace-format';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateTask } from '@/hooks/useTasks';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const createTaskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH'] as const),
  type: z.enum(['CALL', 'EMAIL', 'MEETING', 'FOLLOW_UP', 'OTHER'] as const).optional(),
  assignedTo: z.string().optional(),
  dueDate: z.string().optional(),
  leadId: z.string().optional(),
  customerId: z.string().optional(),
  dealId: z.string().optional(),
  reminderAt: z.string().optional(),
});

type CreateTaskFormData = z.infer<typeof createTaskSchema>;

export default function NewTaskPage() {
  const { timezone } = useWorkspaceFormat();
  const router = useRouter();
  const { mutate: createTask, isPending, error: mutationError } = useCreateTask();
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });
  const { data: leadsData } = useLeads({ limit: 100 });
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: dealsData } = useDeals({ limit: 100 });

const {
  register,
  setError,
  handleSubmit,
  formState: { errors },
} = useForm({
  resolver: zodResolver(createTaskSchema),
  defaultValues: {
    title: '',
    description: '',
    status: 'OPEN' as const,
    priority: 'MEDIUM' as const,
    type: undefined,
    assignedTo: '',
    dueDate: '',
    leadId: '',
    customerId: '',
    dealId: '',
    reminderAt: '',
  },
});

  const onSubmit = (data: CreateTaskFormData) => {
    try {
      if (data.dueDate) data.dueDate = dateTimeToUtc(data.dueDate, timezone);
      if (data.reminderAt) data.reminderAt = dateTimeToUtc(data.reminderAt, timezone);

    createTask(data, {
      onSuccess: () => {
        router.push('/tasks');
      },
    });
    } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'Invalid date or time' });
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/tasks">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add Task</h2>
            <p className="text-muted-foreground">Create a new task</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          {errors.root && <p role="alert" className="text-danger">{errors.root.message}</p>}
          <p className="text-xs text-muted-foreground">Times use {timezone}. Reminders appear in the notification center.</p>
          <Input
            label="Title"
            placeholder="Follow up with client"
            error={errors.title?.message}
            {...register('title')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Description</label>
            <textarea
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Task details..."
              {...register('description')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Status</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('status')}
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="DONE">DONE</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Priority</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('priority')}
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Type</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('type')}
              >
                <option value="">Select type</option>
                <option value="CALL">CALL</option>
                <option value="EMAIL">EMAIL</option>
                <option value="MEETING">MEETING</option>
                <option value="FOLLOW_UP">FOLLOW UP</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Due Date</label>
              <input
                type="datetime-local"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('dueDate')}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Related Lead</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('leadId')}
              >
                <option value="">None</option>
                {leadsData?.items.map((lead) => (
                  <option key={lead._id} value={lead._id}>
                    {lead.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Related Customer</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('customerId')}
              >
                <option value="">None</option>
                {customersData?.items.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Related Deal</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('dealId')}
              >
                <option value="">None</option>
                {dealsData?.items.map((deal) => (
                  <option key={deal._id} value={deal._id}>
                    {deal.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Reminder</label>
            <input
              type="datetime-local"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('reminderAt')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/tasks">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create Task
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}