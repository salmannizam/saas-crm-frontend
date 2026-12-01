'use client';

import CommunicationPreferencesEditor from '@/components/customers/CommunicationPreferencesEditor';
import { CommunicationPreferences } from '@/types/communication';

import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useContact, useUpdateContact } from '@/hooks/useContacts';
import { useCustomers } from '@/hooks/useCustomers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';

const updateContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  designation: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  isPrimary: z.boolean(),
});

type UpdateContactFormData = z.infer<typeof updateContactSchema>;

export default function EditContactPage() {
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const router = useRouter();
  const [preferenceEdit, setPreferenceEdit] = useState<{ recordId: string; value: CommunicationPreferences }>();
  const params = useParams();
  const contactId = params.id as string;
  const preferences = preferenceEdit?.recordId === contactId ? preferenceEdit.value : undefined;
  const setPreferences = (value: CommunicationPreferences) => setPreferenceEdit({ recordId: contactId, value });

  const { data: contact, isLoading: contactLoading } = useContact(contactId);
  const { mutate: updateContact, isPending, error: mutationError } = useUpdateContact();
  const { data: customersData } = useCustomers({ limit: 100 });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateContactFormData>({
    resolver: zodResolver(updateContactSchema),
  });

  useEffect(() => {
    if (contact) {
      reset({
        firstName: contact.firstName,
        lastName: contact.lastName || '',
        email: contact.email,
        phone: contact.phone || '',
        designation: contact.designation || '',
        customerId: contact.customerId,
        isPrimary: contact.isPrimary,
      });
    }
  }, [contact, reset]);

  const onSubmit = (data: UpdateContactFormData) => {
    updateContact(
      { id: contactId, data: { ...data, communicationPreferences: preferences, customFields: { ...contact?.customFields, ...customFields } } },
      {
        onSuccess: () => {
          router.push('/contacts');
        },
      }
    );
  };

  if (contactLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!contact) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Contact not found</p>
        </div>
      </DashboardLayout>
    );
  }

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
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Contact</h2>
            <p className="text-muted-foreground">
              {contact.firstName} {contact.lastName}
            </p>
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

          <CommunicationPreferencesEditor value={preferences || contact.communicationPreferences} onChange={setPreferences} disabled={isPending} />
          <CustomFieldsInput entity="contacts" values={{ ...contact.customFields, ...customFields }} onChange={setCustomFields} />

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/contacts">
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
