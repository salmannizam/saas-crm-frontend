'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useInvoices, useRecordPayment, useDeleteInvoice } from '@/hooks/useInvoices';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { InvoiceStatus } from '@/types/invoice';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Receipt,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react';

const INVOICE_STATUSES: InvoiceStatus[] = ['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'];

const STATUS_COLORS: Record<InvoiceStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground border-border',
  SENT: 'bg-info/10 text-info border-info/20',
  PAID: 'bg-success/10 text-success border-success/20',
  OVERDUE: 'bg-danger/10 text-danger border-danger/20',
  CANCELLED: 'bg-muted text-muted-foreground border-border',
};

const STATUS_ICONS: Record<InvoiceStatus, React.ReactNode> = {
  DRAFT: <Clock className="h-3.5 w-3.5" />,
  SENT: <CheckCircle className="h-3.5 w-3.5" />,
  PAID: <CheckCircle className="h-3.5 w-3.5" />,
  OVERDUE: <AlertTriangle className="h-3.5 w-3.5" />,
  CANCELLED: <XCircle className="h-3.5 w-3.5" />,
};

export default function InvoicesPage() {
  const { formatDate, formatMoney } = useWorkspaceFormat();
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | ''>('');
  const [paymentAmount, setPaymentAmount] = useState<Record<string, string>>({});

  const limit = 10;
  const { data, isLoading } = useInvoices({
    page,
    limit,
    search: search || undefined,
    status: statusFilter || undefined,
  });

  const recordPayment = useRecordPayment();
  const deleteInvoice = useDeleteInvoice();

  const canCreate = isSuperAdmin() || hasPermission('invoice.create');
  const canUpdate = isSuperAdmin() || hasPermission('invoice.update');
  const canDelete = isSuperAdmin() || hasPermission('invoice.delete');

  const handleRecordPayment = (id: string) => {
    const amount = parseFloat(paymentAmount[id]);
    if (!amount || amount <= 0) return;
    recordPayment.mutate({ id, data: { amount } }, {
      onSuccess: () => {
        setPaymentAmount((prev) => ({ ...prev, [id]: '' }));
      },
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this invoice?')) {
      deleteInvoice.mutate(id);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Invoices</h2>
            <p className="text-muted-foreground">Manage customer invoices and payments</p>
          </div>
          {canCreate && (
            <Link href="/invoices/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Invoice
              </Button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search invoices..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as InvoiceStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            {INVOICE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Invoice #</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Customer</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Amount</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Balance</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Due Date</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      <td colSpan={7} className="px-4 py-4">
                        <div className="h-8 rounded bg-muted animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : data?.items && data.items.length > 0 ? (
                  data.items.map((invoice) => (
                    <tr key={invoice._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                            <Receipt className="h-4 w-4" />
                          </div>
                          <span className="font-medium text-card-foreground">
                            {invoice.invoiceNumber || 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {invoice.customerName || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-card-foreground">
                          {formatMoney(invoice.amount, invoice.currency)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${invoice.balanceDue > 0 ? 'text-danger' : 'text-success'}`}>
                          {formatMoney(invoice.balanceDue, invoice.currency)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={STATUS_COLORS[invoice.status]}>
                          <span className="flex items-center gap-1">
                            {STATUS_ICONS[invoice.status]}
                            {invoice.status}
                          </span>
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {invoice.dueDate
                          ? formatDate(invoice.dueDate)
                          : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {invoice.balanceDue > 0 && canUpdate && (
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                placeholder="Amount"
                                className="h-8 w-20 text-xs"
                                value={paymentAmount[invoice._id] || ''}
                                onChange={(e) => setPaymentAmount({ ...paymentAmount, [invoice._id]: e.target.value })}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => handleRecordPayment(invoice._id)}
                                isLoading={recordPayment.isPending}
                              >
                                <DollarSign className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                          {canUpdate && (
                            <Link href={`/invoices/${invoice._id}`}>
                              <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canDelete && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(invoice._id)}>
                              <Trash2 className="h-4 w-4 text-danger" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No invoices found
                    </td>
                  </tr>
                )}
              </tbody>
            </table></div>
          </div>

          {/* Pagination */}
          {data?.meta && data.meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, data.meta.total)} of {data.meta.total} invoices
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground">Page {page} of {data.meta.totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page === data.meta.totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}