'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useQuotations, useUpdateQuotationStatus, useDeleteQuotation } from '@/hooks/useQuotations';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { QuotationStatus } from '@/types/quotation';
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, FileText, DollarSign } from 'lucide-react';

const QUOTATION_STATUSES: QuotationStatus[] = ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED'];

const STATUS_COLORS: Record<QuotationStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground border-border',
  SENT: 'bg-info/10 text-info border-info/20',
  ACCEPTED: 'bg-success/10 text-success border-success/20',
  REJECTED: 'bg-danger/10 text-danger border-danger/20',
};

export default function QuotationsPage() {
  const { formatMoney } = useWorkspaceFormat();
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | ''>('');

  const limit = 10;
  const { data, isLoading } = useQuotations({
    page,
    limit,
    search: search || undefined,
    status: statusFilter || undefined,
  });

  const updateStatus = useUpdateQuotationStatus();
  const deleteQuotation = useDeleteQuotation();

  const canCreate = isSuperAdmin() || hasPermission('quotation.create');
  const canUpdate = isSuperAdmin() || hasPermission('quotation.update');
  const canDelete = isSuperAdmin() || hasPermission('quotation.delete');

  const handleStatusChange = (id: string, status: QuotationStatus) => {
    updateStatus.mutate({ id, status });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this quotation?')) {
      deleteQuotation.mutate(id);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Quotations</h2>
            <p className="text-muted-foreground">Manage price quotes for customers</p>
          </div>
          {canCreate && (
            <Link href="/quotations/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Quotation
              </Button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search quotations..."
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
              setStatusFilter(e.target.value as QuotationStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            {QUOTATION_STATUSES.map((s) => (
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
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Quotation #</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Customer</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Items</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Total</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      <td colSpan={6} className="px-4 py-4">
                        <div className="h-8 rounded bg-muted animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : data?.items && data.items.length > 0 ? (
                  data.items.map((quotation) => (
                    <tr key={quotation._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-card-foreground">
                              {quotation.quotationNumber || 'N/A'}
                            </p>
                            {quotation.dealTitle && (
                              <p className="text-xs text-muted-foreground">{quotation.dealTitle}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {quotation.customerName || '-'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {quotation.items?.length || 0} items
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1 font-medium text-card-foreground">
                          <DollarSign className="h-3.5 w-3.5" />
                          {formatMoney(quotation.totalAmount, quotation.currency)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {canUpdate ? (
                          <select
                            value={quotation.status}
                            onChange={(e) => handleStatusChange(quotation._id, e.target.value as QuotationStatus)}
                            className={`rounded-md border px-2 py-1 text-xs font-medium ${STATUS_COLORS[quotation.status]}`}
                          >
                            {QUOTATION_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <Badge className={STATUS_COLORS[quotation.status]}>{quotation.status}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {canUpdate && (
                            <Link href={`/quotations/${quotation._id}`}>
                              <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canDelete && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(quotation._id)}>
                              <Trash2 className="h-4 w-4 text-danger" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      No quotations found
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
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, data.meta.total)} of {data.meta.total} quotations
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