'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCustomers, useDeleteCustomer } from '@/hooks/useCustomers';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Building2, Globe, Phone } from 'lucide-react';
import { usePublicSettings } from '@/hooks/useSettings';
import CustomFieldFilters from '@/components/customization/CustomFieldFilters';
import CsvExportButton from '@/components/customization/CsvExportButton';
import CsvImportButton from '@/components/customization/CsvImportButton';
import SavedViewsControl from '@/components/filters/SavedViewsControl';
import TablePreferences from '@/components/filters/TablePreferences';
import SortableHeader from '@/components/filters/SortableHeader';

export default function CustomersPage() {
  const { data: workspace } = usePublicSettings();
  const customerLabel = workspace?.customization?.labels.customers || 'Customers';
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [ownerId] = useState('');
  const [customFilters, setCustomFilters] = useState<Record<string, string>>({});
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const limit = 10;
  const { data, isLoading } = useCustomers({
    page,
    limit,
    search: search || undefined,
    ownerId: ownerId || undefined,
    sortBy, sortOrder,
    ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])),
  });

  const deleteCustomer = useDeleteCustomer();

  const canCreate = isSuperAdmin() || hasPermission('customer.create');
  const canUpdate = isSuperAdmin() || hasPermission('customer.update');
  const canDelete = isSuperAdmin() || hasPermission('customer.delete');
  const canExport = hasPermission('customer.export');

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this customer?')) {
      deleteCustomer.mutate(id);
    }
  };
  const applySavedView = (filters: Record<string, unknown>) => {
    setSearch(typeof filters.search === 'string' ? filters.search : '');
    setCustomFilters(Object.fromEntries(Object.entries(filters).filter(([key]) => key.startsWith('customField_')).map(([key, value]) => [key.slice('customField_'.length), String(value)])));
    setHiddenColumns(Array.isArray(filters.hiddenColumns) ? filters.hiddenColumns.filter((value): value is string => typeof value === 'string') : []);
    if (typeof filters.sortBy === 'string') setSortBy(filters.sortBy);
    if (filters.sortOrder === 'asc' || filters.sortOrder === 'desc') setSortOrder(filters.sortOrder);
    setPage(1);
  };
  const changeSort = (column: string) => { setSortOrder(sortBy === column && sortOrder === 'desc' ? 'asc' : 'desc'); setSortBy(column); setPage(1); };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{customerLabel}</h2>
            <p className="text-muted-foreground">Manage your customer accounts</p>
            {canUpdate && <Link href="/customers/duplicates" className="mt-1 inline-block text-sm text-primary hover:underline">Review possible duplicates</Link>}
          </div>
          <div className="flex items-center gap-2">{canExport && <CsvExportButton endpoint="/customers/export.csv" filename="customers.csv" params={{ search: search || undefined, ownerId: ownerId || undefined, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} />}{canCreate && <CsvImportButton entity="customers" label={customerLabel} />}<SavedViewsControl module="CUSTOMERS" filters={{ search: search || undefined, sortBy, sortOrder, hiddenColumns, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} onApply={applySavedView} />{canCreate && (
            <Link href="/customers/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add {customerLabel.replace(/s$/i, '')}
              </Button>
            </Link>
          )}</div>
        </div>
        <div className="flex justify-end"><TablePreferences tableClass="crm-customers" columns={[{ key: 'customer', label: customerLabel }, { key: 'contact', label: 'Contact' }, { key: 'industry', label: 'Industry' }, { key: 'owner', label: 'Owner' }]} hidden={hiddenColumns} onHiddenChange={setHiddenColumns} /></div>
        <CustomFieldFilters entity="customers" values={customFilters} onChange={(values) => { setCustomFilters(values); setPage(1); }} />

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search customers..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="crm-customers w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <SortableHeader column="name" dataColumn="customer" label={customerLabel} sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <SortableHeader column="email" dataColumn="contact" label="Contact" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <SortableHeader column="industry" label="Industry" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <SortableHeader column="ownerId" label="Owner" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      <td colSpan={5} className="px-4 py-4">
                        <div className="h-8 rounded bg-muted animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : data?.items && data.items.length > 0 ? (
                  data.items.map((customer) => (
                    <tr
                      key={customer._id}
                      className="border-b border-border hover:bg-accent/50 transition-colors"
                    >
                      <td data-column="customer" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-card-foreground">{customer.name}</p>
                            {customer.website && (
                              <a
                                href={customer.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs text-brand hover:underline"
                              >
                                <Globe className="h-3 w-3" />
                                {customer.website}
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td data-column="contact" className="px-4 py-3">
                        <div className="space-y-1">
                          {customer.email && (
                            <p className="text-sm text-muted-foreground">{customer.email}</p>
                          )}
                          {customer.phone && (
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              {customer.phone}
                            </p>
                          )}
                        </div>
                      </td>
                      <td data-column="industry" className="px-4 py-3 text-muted-foreground">
                        {customer.industry || '-'}
                      </td>
                      <td data-column="owner" className="px-4 py-3 text-muted-foreground">
                        {customer.ownerName || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {canUpdate && (
                            <Link href={`/customers/${customer._id}`}>
                              <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(customer._id)}
                            >
                              <Trash2 className="h-4 w-4 text-danger" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No customers found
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
                Showing {(page - 1) * limit + 1} to{' '}
                {Math.min(page * limit, data.meta.total)} of {data.meta.total} customers
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {data.meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page === data.meta.totalPages}
                >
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
