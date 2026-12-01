'use client';

import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useLead, useUpdateLead, useConvertLead } from '@/hooks/useLeads';
import { useUsers } from '@/hooks/useUsers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft, UserCheck } from 'lucide-react';
import Link from 'next/link';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const updateLeadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  company: z.string().optional(),
  assignedTo: z.string().optional(),
  source: z.string().optional(),
  notes: z.string().optional(),
  status: z.string().min(1),
  customFields: z.record(z.string(), z.unknown()).optional(),
}).refine(data => !!data.email?.trim() || !!data.phone?.trim(), { path: ['phone'], message: 'Enter an email address or phone number' });

type UpdateLeadFormData = z.infer<typeof updateLeadSchema>;

export default function EditLeadPage() {
  const router = useRouter();
  const params = useParams();
  const leadId = params.id as string;
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const { data: workspace } = usePublicSettings();
  const leadStatuses = workspace?.customization?.leadStatuses || ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'].map((key) => ({ key, label: key }));

  const { data: lead, isLoading: leadLoading } = useLead(leadId);
  const { mutate: updateLead, isPending, error: mutationError } = useUpdateLead();
  const { mutate: convertLead, isPending: converting } = useConvertLead();
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateLeadFormData>({
    resolver: zodResolver(updateLeadSchema),
  });

  useEffect(() => {
    if (lead) {
      reset({
        name: lead.name,
        email: lead.email,
        phone: lead.phone || '',
        company: lead.company || '',
        assignedTo: lead.assignedTo || '',
        source: lead.source || '',
        notes: lead.notes || '',
        status: lead.status,
      });
    }
  }, [lead, reset]);

  const onSubmit = (data: UpdateLeadFormData) => {
    updateLead(
      { id: leadId, data: { ...data, customFields: { ...lead?.customFields, ...customFields } } },
      {
        onSuccess: () => {
          router.push('/leads');
        },
      }
    );
  };

  const handleConvert = () => {
    if (confirm('Convert this lead to a customer?')) {
      convertLead(leadId, {
        onSuccess: () => {
          router.push('/customers');
        },
      });
    }
  };

  if (leadLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!lead) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Lead not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/leads">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Lead</h2>
              <p className="text-muted-foreground">{lead.name} — {lead.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleConvert}
            isLoading={converting}
          >
            <UserCheck className="mr-2 h-4 w-4" />
            Convert to Customer
          </Button>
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
                {usersData?.items.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.firstName} {user.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Status</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('status')}
              >
                {leadStatuses.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
              {errors.status && (
                <p className="mt-1 text-sm text-danger">{errors.status.message}</p>
              )}
            </div>
          </div>

          <CustomFieldsInput entity="leads" values={{ ...lead.customFields, ...customFields }} onChange={setCustomFields} />

          <Input
            label="Source"
            placeholder="Website, Referral, etc."
            error={errors.source?.message}
            {...register('source')}
          />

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

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/leads">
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
