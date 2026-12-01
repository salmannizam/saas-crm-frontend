'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useRouter, useParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useInvoice, useUpdateInvoice, useRecordPayment } from '@/hooks/useInvoices';
import { useCustomers } from '@/hooks/useCustomers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft, DollarSign } from 'lucide-react';
import Link from 'next/link';

const updateInvoiceSchema = z.object({
  invoiceNumber: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  amount: z.number().min(0.01),
  paidAmount: z.number().min(0),
  status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'] as const),
  dueDate: z.string().optional(),
  currency: z.string(),
  notes: z.string().optional(),
});

type UpdateInvoiceFormData = z.infer<typeof updateInvoiceSchema>;


export default function EditInvoicePage() {
  const { formatMoney, currency } = useWorkspaceFormat();
  const router = useRouter();
  const params = useParams();
  const invoiceId = params.id as string;

  const { data: invoice, isLoading: invoiceLoading } = useInvoice(invoiceId);
  const { mutate: updateInvoice, isPending, error: mutationError } = useUpdateInvoice();
  const { mutate: recordPayment, isPending: recordingPayment } = useRecordPayment();
  const { data: customersData } = useCustomers({ limit: 100 });

const {
  register,
  handleSubmit,
  reset,
  control,
  formState: { errors },
} = useForm({
  resolver: zodResolver(updateInvoiceSchema),
  defaultValues: {
    invoiceNumber: '',
    customerId: '',
    amount: 0,
    paidAmount: 0,
    status: 'DRAFT' as const,
    dueDate: '',
    currency: currency,
    notes: '',
  },
});

  const amount = useWatch({ control, name: 'amount' }) || 0;
  const paidAmount = useWatch({ control, name: 'paidAmount' }) || 0;
  const balanceDue = amount - paidAmount;

  useEffect(() => {
    if (invoice) {
      reset({
        invoiceNumber: invoice.invoiceNumber || '',
        customerId: invoice.customerId,
        amount: invoice.amount,
        paidAmount: invoice.paidAmount,
        status: invoice.status,
        dueDate: invoice.dueDate ? invoice.dueDate.split('T')[0] : '',
        currency: invoice.currency || currency,
        notes: invoice.notes || '',
      });
    }
  }, [invoice, reset, currency]);

  const selectedCurrency = useWatch({ control, name: 'currency' }) || currency;
  const onSubmit = (data: UpdateInvoiceFormData) => {
    updateInvoice(
      { id: invoiceId, data },
      {
        onSuccess: () => {
          router.push('/invoices');
        },
      }
    );
  };

  const handleRecordPayment = () => {
    const payment = prompt('Enter payment amount:');
    if (!payment) return;
    const amount = parseFloat(payment);
    if (amount > 0) {
      recordPayment({ id: invoiceId, data: { amount } });
    }
  };

  if (invoiceLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!invoice) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Invoice not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/invoices">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Invoice</h2>
              <p className="text-muted-foreground">{invoice.invoiceNumber || 'N/A'}</p>
            </div>
          </div>
          {balanceDue > 0 && (
            <Button variant="outline" onClick={handleRecordPayment} isLoading={recordingPayment}>
              <DollarSign className="mr-2 h-4 w-4" />
              Record Payment
            </Button>
          )}
        </div>

        {/* Balance Card */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Total Amount</p>
            <p className="text-xl font-bold text-card-foreground">{formatMoney(amount, selectedCurrency)}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Paid</p>
            <p className="text-xl font-bold text-success">{formatMoney(paidAmount, selectedCurrency)}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Balance Due</p>
            <p className={`text-xl font-bold ${balanceDue > 0 ? 'text-danger' : 'text-success'}`}>
              {formatMoney(balanceDue, selectedCurrency)}
            </p>
          </div>
        </div>

        {!!invoice.items?.length && <section className="overflow-x-auto rounded-xl border border-border bg-card p-4"><h3 className="mb-3 font-semibold">Invoice line items</h3><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Item</th><th className="p-2">Quantity</th><th className="p-2">Unit price</th><th className="p-2">Total</th></tr></thead><tbody>{invoice.items.map((item, index) => <tr key={index} className="border-t border-border"><td className="p-2">{item.name}<span className="block text-xs text-muted-foreground">{item.sku} {item.unit}</span></td><td className="p-2">{item.quantity}</td><td className="p-2">{formatMoney(item.price, selectedCurrency)}</td><td className="p-2">{formatMoney(item.price * item.quantity, selectedCurrency)}</td></tr>)}</tbody></table><p className="mt-2 text-xs text-muted-foreground">Saved when the quotation was selected; later catalog edits do not change this invoice.</p></section>}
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

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Amount"
              readOnly={!!invoice.items?.length}
              type="number"
              min={0.01}
              step="0.01"
              error={errors.amount?.message}
              {...register('amount', { valueAsNumber: true })}
            />
            <Input
              label="Paid Amount"
              type="number"
              min={0}
              step="0.01"
              error={errors.paidAmount?.message}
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

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Due Date</label>
            <input
              type="date"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('dueDate')}
            />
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
              Save Changes
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}