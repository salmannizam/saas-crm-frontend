'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useRouter, useParams } from 'next/navigation';
import { useForm, useWatch, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useQuotation, useUpdateQuotation } from '@/hooks/useQuotations';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';

const itemSchema = z.object({
  name: z.string().min(1, 'Item name required'),
  quantity: z.number().min(1, 'Min 1'),
  price: z.number().min(0, 'Min 0'),
});

const updateQuotationSchema = z.object({
  quotationNumber: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  dealId: z.string().optional(),
  items: z.array(itemSchema).min(1, 'At least one item required'),
  tax: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  currency: z.string(),
  notes: z.string().optional(),
  validUntil: z.string().optional(),
});

type UpdateQuotationFormData = z.infer<typeof updateQuotationSchema>;

export default function EditQuotationPage() {
  const { formatMoney, currency } = useWorkspaceFormat();
  const router = useRouter();
  const params = useParams();
  const quotationId = params.id as string;

  const { data: quotation, isLoading: quotationLoading } = useQuotation(quotationId);
  const { mutate: updateQuotation, isPending, error: mutationError } = useUpdateQuotation();
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: dealsData } = useDeals({ limit: 100 });

  const {
    register,
    control,
    handleSubmit,

    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateQuotationSchema),
    defaultValues: {
      quotationNumber: '',
      customerId: '',
      dealId: '',
      items: [{ name: '', quantity: 1, price: 0 }],
      tax: 0,
      discount: 0,
      currency: currency,
      notes: '',
      validUntil: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const items = useWatch({ control, name: 'items' }) || [];
  const tax = useWatch({ control, name: 'tax' }) || 0;
  const discount = useWatch({ control, name: 'discount' }) || 0;

  const subtotal = items.reduce((sum, item) => sum + (item.quantity || 0) * (item.price || 0), 0);
  const taxAmount = subtotal * (tax / 100);
  const discountAmount = subtotal * (discount / 100);
  const totalAmount = subtotal + taxAmount - discountAmount;

  useEffect(() => {
    if (quotation) {
      reset({
        quotationNumber: quotation.quotationNumber || '',
        customerId: quotation.customerId,
        dealId: quotation.dealId || '',
        items: quotation.items?.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
        })) || [{ name: '', quantity: 1, price: 0 }],
        tax: quotation.tax || 0,
        discount: quotation.discount || 0,
        currency: quotation.currency || currency,
        notes: quotation.notes || '',
        validUntil: quotation.validUntil ? quotation.validUntil.split('T')[0] : '',
      });
    }
  }, [quotation, reset, currency]);

  const selectedCurrency = useWatch({ control, name: 'currency' }) || currency;
  const onSubmit = (data: UpdateQuotationFormData) => {
    updateQuotation(
      { id: quotationId, data },
      {
        onSuccess: () => {
          router.push('/quotations');
        },
      }
    );
  };

  if (quotationLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!quotation) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Quotation not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/quotations">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Quotation</h2>
            <p className="text-muted-foreground">{quotation.quotationNumber || 'N/A'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Quotation Number"
              placeholder="QT-001"
              {...register('quotationNumber')}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Customer</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('customerId')}
              >
                <option value="">Select customer</option>
                {customersData?.items.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {errors.customerId && (
                <p className="mt-1 text-sm text-danger">{errors.customerId.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Related Deal</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('dealId')}
              >
                <option value="">None</option>
                {dealsData?.items.map((d) => (
                  <option key={d._id} value={d._id}>{d.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Valid Until</label>
              <input
                type="date"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('validUntil')}
              />
            </div>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <label className="text-sm font-medium text-foreground">Line Items</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ name: '', quantity: 1, price: 0 })}
              >
                <Plus className="mr-1 h-3 w-3" />
                Add Item
              </Button>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div key={field.id} className="grid gap-3 sm:grid-cols-12 items-end rounded-md border border-border p-3">
                  <div className="sm:col-span-5">
                    <Input
                      placeholder="Item name"
                      error={errors.items?.[index]?.name?.message}
                      {...register(`items.${index}.name`)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      type="number"
                      placeholder="Qty"
                      min={1}
                      {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      type="number"
                      placeholder="Price"
                      min={0}
                      step="0.01"
                      {...register(`items.${index}.price`, { valueAsNumber: true })}
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-medium text-card-foreground">
                      {formatMoney((items[index]?.quantity || 0) * (items[index]?.price || 0), selectedCurrency)}
                    </span>
                    {fields.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Tax (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                placeholder="0"
                {...register('tax', { valueAsNumber: true })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Discount (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                placeholder="0"
                {...register('discount', { valueAsNumber: true })}
              />
            </div>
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
          </div>

          <div className="rounded-md bg-muted/50 p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium text-card-foreground">{formatMoney(subtotal, selectedCurrency)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax ({tax}%)</span>
              <span className="font-medium text-card-foreground">+{formatMoney(taxAmount, selectedCurrency)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Discount ({discount}%)</span>
              <span className="font-medium text-card-foreground">-{formatMoney(discountAmount, selectedCurrency)}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between">
              <span className="font-semibold text-card-foreground">Total</span>
              <span className="text-lg font-bold text-brand">{formatMoney(totalAmount, selectedCurrency)}</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Notes</label>
            <textarea
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Additional notes..."
              {...register('notes')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/quotations">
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