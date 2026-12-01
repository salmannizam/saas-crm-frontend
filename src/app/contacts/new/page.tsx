'use client';

import CommunicationPreferencesEditor from '@/components/customers/CommunicationPreferencesEditor';
import { CommunicationPreferences } from '@/types/communication';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateContact } from '@/hooks/useContacts';
import { useCustomers } from '@/hooks/useCustomers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const createContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  designation: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  isPrimary: z.boolean(),
});

type CreateContactFormData = z.infer<typeof createContactSchema>;

export default function NewContactPage() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<CommunicationPreferences>();
  const { data: workspace } = usePublicSettings();
  const contactLabel = workspace?.customization?.labels.contacts || 'Contacts';
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const { mutate: createContact, isPending, error: mutationError } = useCreateContact();
  const { data: customersData } = useCustomers({ limit: 100 });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      designation: '',
      customerId: '',
      isPrimary: false,
    },
  });

  const onSubmit = (data: CreateContactFormData) => {
    createContact({ ...data, communicationPreferences: preferences, customFields }, {
      onSuccess: () => {
        router.push('/contacts');
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/contacts">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add {contactLabel.replace(/ies$/i, 'y').replace(/s$/i, '')}</h2>
            <p className="text-muted-foreground">Create a new contact for a customer</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              placeholder="John"
              error={errors.firstName?.message}
              {...register('firstName')}
            />
            <Input
              label="Last Name"
              placeholder="Doe"
              {...register('lastName')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              placeholder="john@company.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Phone"
              placeholder="+1 234 567 890"
              {...register('phone')}
            />
          </div>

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
            <Input
              label="Designation"
              placeholder="Sales Manager"
              {...register('designation')}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isPrimary"
              className="h-4 w-4 rounded border-border"
              {...register('isPrimary')}
            />
            <label htmlFor="isPrimary" className="text-sm text-foreground">
              Primary contact for this customer
            </label>
          </div>

          <CommunicationPreferencesEditor value={preferences} onChange={setPreferences} disabled={isPending} />
          <CustomFieldsInput entity="contacts" values={customFields} onChange={setCustomFields} />

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/contacts">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create {contactLabel.replace(/ies$/i, 'y').replace(/s$/i, '')}
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
