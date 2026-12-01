'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateCustomer } from '@/hooks/useCustomers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import CustomFieldsInput from '@/components/customization/CustomFieldsInput';
import { usePublicSettings } from '@/hooks/useSettings';

const createCustomerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
}).refine(data => !!data.email?.trim() || !!data.phone?.trim(), { path: ['phone'], message: 'Enter an email address or phone number' });

type CreateCustomerFormData = z.infer<typeof createCustomerSchema>;

export default function NewCustomerPage() {
  const router = useRouter();
  const [customFields, setCustomFields] = useState<Record<string, unknown>>({});
  const { data: workspace } = usePublicSettings();
  const customerLabel = workspace?.customization?.labels.customers || 'Customers';
  const { mutate: createCustomer, isPending, error: mutationError } = useCreateCustomer();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateCustomerFormData>({
    resolver: zodResolver(createCustomerSchema),
  });

  const onSubmit = (data: CreateCustomerFormData) => {
    const payload = {
      ...data,
      customFields,
      email: data.email || undefined,
      website: data.website || undefined,
    };
    createCustomer(payload, {
      onSuccess: () => {
        router.push('/customers');
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/customers">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add {customerLabel.replace(/ies$/i, 'y').replace(/s$/i, '')}</h2>
            <p className="text-muted-foreground">Create a new {customerLabel.replace(/ies$/i, 'y').replace(/s$/i, '').toLowerCase()}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              placeholder="Acme Corporation"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email"
              type="email"
              placeholder="contact@acme.com"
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
              label="Industry"
              placeholder="Technology, Healthcare, etc."
              error={errors.industry?.message}
              {...register('industry')}
            />
          </div>

          <Input
            label="Website"
            placeholder="https://acme.com"
            error={errors.website?.message}
            {...register('website')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Address</label>
            <textarea
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="123 Business Ave, Suite 100, New York, NY 10001"
              {...register('address')}
            />
            {errors.address && (
              <p className="mt-1 text-sm text-danger">{errors.address.message}</p>
            )}
          </div>

          <CustomFieldsInput entity="customers" values={customFields} onChange={setCustomFields} />

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/customers">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create Customer
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
