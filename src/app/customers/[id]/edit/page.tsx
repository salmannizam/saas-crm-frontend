'use client';

import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCustomer, useUpdateCustomer } from '@/hooks/useCustomers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const updateCustomerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
}).refine(data => !!data.email?.trim() || !!data.phone?.trim(), { path: ['phone'], message: 'Enter an email address or phone number' });

type UpdateCustomerFormData = z.infer<typeof updateCustomerSchema>;

export default function EditCustomerPage() {
  const router = useRouter();
  const params = useParams();
  const customerId = params.id as string;

  const { data: customer, isLoading: customerLoading } = useCustomer(customerId);
  const { mutate: updateCustomer, isPending, error: mutationError } = useUpdateCustomer();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateCustomerFormData>({
    resolver: zodResolver(updateCustomerSchema),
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

  const onSubmit = (data: UpdateCustomerFormData) => {
    const payload = {
      ...data,
      email: data.email || undefined,
      website: data.website || undefined,
    };
    updateCustomer(
      { id: customerId, data: payload },
      {
        onSuccess: () => {
          router.push(`/customers/${customerId}`);
        },
      }
    );
  };

  if (customerLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!customer) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Customer not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href={`/customers/${customerId}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Customer</h2>
            <p className="text-muted-foreground">{customer.name}</p>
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

          <div className="flex justify-end gap-3 pt-4">
            <Link href={`/customers/${customerId}`}>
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