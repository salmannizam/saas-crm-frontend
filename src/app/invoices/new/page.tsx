'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateInvoice } from '@/hooks/useInvoices';
import { useCustomers } from '@/hooks/useCustomers';
import { useQuotations } from '@/hooks/useQuotations';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const createInvoiceSchema = z.object({
  invoiceNumber: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  quotationId: z.string().optional(),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  paidAmount: z.number().min(0).optional(),
  status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'] as const),
  dueDate: z.string().optional(),
  currency: z.string(),
  notes: z.string().optional(),
});

type CreateInvoiceFormData = z.infer<typeof createInvoiceSchema>;

export default function NewInvoicePage() {
  const { currency } = useWorkspaceFormat();
  const router = useRouter();
  const { mutate: createInvoice, isPending, error: mutationError } = useCreateInvoice();
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: quotationsData } = useQuotations({ limit: 100, status: 'ACCEPTED' });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm({
    resolver: zodResolver(createInvoiceSchema),
    defaultValues: {
      invoiceNumber: '',
      customerId: '',
      quotationId: '',
      amount: 0,
      paidAmount: 0,
      status: 'DRAFT' as const,
      dueDate: '',
      currency: currency,
      notes: '',
    },
  });

  const selectedQuotationId = useWatch({ control, name: 'quotationId' });

  const handleQuotationChange = (quotationId: string) => {
    setValue('quotationId', quotationId);
    const quotation = quotationsData?.items.find((q) => q._id === quotationId);
    if (quotation) {
      setValue('amount', quotation.totalAmount);
      setValue('customerId', quotation.customerId);
      setValue('currency', quotation.currency || currency);
    }
  };

  useEffect(() => { if (!dirtyFields.currency) setValue('currency', currency); }, [currency, dirtyFields.currency, setValue]);

  const onSubmit = (data: CreateInvoiceFormData) => {
    createInvoice(data, {
      onSuccess: () => {
        router.push('/invoices');
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/invoices">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add Invoice</h2>
            <p className="text-muted-foreground">Create a new invoice</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Invoice Number"
              placeholder="INV-001"
              {...register('invoiceNumber')}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Status</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('status')}
              >
                <option value="DRAFT">DRAFT</option>
                <option value="SENT">SENT</option>
                <option value="PAID">PAID</option>
                <option value="OVERDUE">OVERDUE</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">From Quotation</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={selectedQuotationId || ''}
                onChange={(e) => handleQuotationChange(e.target.value)}
              >
                <option value="">None (Manual)</option>
                {quotationsData?.items.map((q) => (
                  <option key={q._id} value={q._id}>
                    {q.quotationNumber || 'N/A'} - {q.customerName} (${q.totalAmount})
                  </option>
                ))}
              </select>
            </div>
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

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Amount"
              type="number"
              min={0.01}
              step="0.01"
              placeholder="1000.00"
              error={errors.amount?.message}
              {...register('amount', { valueAsNumber: true })}
            />
            <Input
              label="Paid Amount"
              type="number"
              min={0}
              step="0.01"
              placeholder="0.00"
              {...register('paidAmount', { valueAsNumber: true })}
            />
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Due Date</label>
              <input
                type="date"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('dueDate')}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Notes</label>
            <textarea
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Invoice notes..."
              {...register('notes')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/invoices">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create Invoice
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
