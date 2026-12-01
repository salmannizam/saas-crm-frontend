'use client';
import CommunicationPreferencesEditor from './CommunicationPreferencesEditor';
import { CommunicationPreferences } from '@/types/communication';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Customer } from '@/types/customer';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const customerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(30, 'Phone too long').optional().or(z.literal('')),
  address: z.string().max(500, 'Address too long').optional().or(z.literal('')),
  industry: z.string().max(100, 'Industry too long').optional().or(z.literal('')),
  website: z
    .string()
    .url('Invalid URL')
    .optional()
    .or(z.literal('')),
  customFields: z.record(z.string(), z.unknown()).optional(),
}).refine(data => !!data.email?.trim() || !!data.phone?.trim(), { path: ['phone'], message: 'Enter an email address or phone number' });

export type CustomerFormData = z.infer<typeof customerSchema> & { communicationPreferences?: CommunicationPreferences };

interface CustomerFormProps {
  customer?: Customer;
  onSubmit: (data: CustomerFormData) => void;
  isLoading?: boolean;
  submitLabel?: string;
}

export default function CustomerForm({
  customer,
  onSubmit,
  isLoading,
  submitLabel = 'Save Customer',
}: CustomerFormProps) {
  const router = useRouter();
  const [preferenceEdit, setPreferenceEdit] = useState<{ recordId: string; value: CommunicationPreferences }>();
  const recordId = customer?._id || 'new';
  const preferences = preferenceEdit?.recordId === recordId ? preferenceEdit.value : undefined;
  const setPreferences = (value: CommunicationPreferences) => setPreferenceEdit({ recordId, value });
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const { data: workspace } = usePublicSettings();
  const customerLabel = workspace?.customization?.labels.customers || 'Customers';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      address: '',
      industry: '',
      website: '',
    },
  });

  useEffect(() => {
    if (customer) {
      reset({
        name: customer.name,
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || '',
        industry: customer.industry || '',
        website: customer.website || '',
      });
    }
  }, [customer, reset]);

  return (
    <form onSubmit={handleSubmit((data) => onSubmit({ ...data, communicationPreferences: preferences, customFields: { ...customer?.customFields, ...customFields } }))} className="space-y-6 max-w-2xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Name */}
        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-medium text-foreground">
            {customerLabel.replace(/ies$/i, 'y').replace(/s$/i, '')} Name <span className="text-danger">*</span>
          </label>
          <Input
            {...register('name')}
            placeholder="Acme Corporation"
            error={errors.name?.message}
          />
        </div>

        {/* Email */}
      <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Email
          </label>
          <Input
            {...register('email')}
            type="email"
            placeholder="contact@acme.com"
            error={errors.email?.message}
          />
        </div>

        {/* Phone */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Phone
          </label>
          <Input
            {...register('phone')}
            type="tel"
            placeholder="+1 (555) 123-4567"
            error={errors.phone?.message}
          />
        </div>

        {/* Industry */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Industry
          </label>
          <Input
            {...register('industry')}
            placeholder="Technology, Healthcare, etc."
            error={errors.industry?.message}
          />
        </div>

        {/* Website */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Website
          </label>
          <Input
            {...register('website')}
            type="url"
            placeholder="https://acme.com"
            error={errors.website?.message}
          />
        </div>

        {/* Address */}
        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-medium text-foreground">
            Address
          </label>
          <textarea
            {...register('address')}
            rows={3}
            placeholder="123 Business Ave, Suite 100, New York, NY 10001"
            className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent resize-none text-sm"
          />
          {errors.address && (
            <p className="text-sm text-danger">{errors.address.message}</p>
          )}
        </div>
      </div>

      <CommunicationPreferencesEditor value={preferences || customer?.communicationPreferences} onChange={setPreferences} disabled={isLoading} />
      <CustomFieldsInput entity="customers" values={{ ...customer?.customFields, ...customFields }} onChange={setCustomFields} />

      <div className="flex items-center gap-4 pt-4">
        <Button type="submit" isLoading={isLoading}>
          {submitLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/customers')}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
