'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useContacts, useDeleteContact } from '@/hooks/useContacts';
import { usePublicSettings } from '@/hooks/useSettings';
import CustomFieldFilters from '@/components/customization/CustomFieldFilters';
import CsvExportButton from '@/components/customization/CsvExportButton';
import CsvImportButton from '@/components/customization/CsvImportButton';
import SavedViewsControl from '@/components/filters/SavedViewsControl';
import TablePreferences from '@/components/filters/TablePreferences';
import SortableHeader from '@/components/filters/SortableHeader';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, User, Mail, Phone, Building2, Star } from 'lucide-react';

export default function ContactsPage() {
  const { data: workspace } = usePublicSettings();
  const contactLabel = workspace?.customization?.labels.contacts || 'Contacts';
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [customFilters, setCustomFilters] = useState<Record<string, string>>({});
  const [customerId, setCustomerId] = useState('');
  const [isPrimary, setIsPrimary] = useState('');
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const limit = 20;
  const { data, isLoading } = useContacts({
    page,
    limit,
    search: search || undefined,
    ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])),
    customerId: customerId || undefined,
    isPrimary: isPrimary || undefined,
    sortBy, sortOrder,
  });

  const deleteContact = useDeleteContact();

  const canCreate = isSuperAdmin() || hasPermission('contact.create');
  const canUpdate = isSuperAdmin() || hasPermission('contact.update');
  const canDelete = isSuperAdmin() || hasPermission('contact.delete');
  const canExport = hasPermission('contact.export');

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this contact?')) {
      deleteContact.mutate(id);
    }
  };
  const applySavedView = (filters: Record<string, unknown>) => {
    setSearch(typeof filters.search === 'string' ? filters.search : '');
    setCustomerId(typeof filters.customerId === 'string' ? filters.customerId : '');
    setIsPrimary(typeof filters.isPrimary === 'string' ? filters.isPrimary : '');
    setHiddenColumns(Array.isArray(filters.hiddenColumns) ? filters.hiddenColumns.filter((value): value is string => typeof value === 'string') : []);
    if (typeof filters.sortBy === 'string') setSortBy(filters.sortBy);
    if (filters.sortOrder === 'asc' || filters.sortOrder === 'desc') setSortOrder(filters.sortOrder);
    setCustomFilters(Object.fromEntries(Object.entries(filters).filter(([key]) => key.startsWith('customField_')).map(([key, value]) => [key.slice('customField_'.length), String(value)])));
    setPage(1);
  };
  const changeSort = (column: string) => { setSortOrder(sortBy === column && sortOrder === 'desc' ? 'asc' : 'desc'); setSortBy(column); setPage(1); };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{contactLabel}</h2>
            <p className="text-muted-foreground">Manage customer contacts</p>
          </div>
          <div className="flex items-center gap-2">{canUpdate && <Link href="/contacts/duplicates" className="text-sm text-primary hover:underline">Review duplicates</Link>}{canExport && <CsvExportButton endpoint="/contacts/export.csv" filename="contacts.csv" params={{ search: search || undefined, customerId: customerId || undefined, isPrimary: isPrimary || undefined, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} />}{canCreate && <CsvImportButton entity="contacts" label={contactLabel} />}<SavedViewsControl module="CONTACTS" filters={{ search: search || undefined, customerId: customerId || undefined, isPrimary: isPrimary || undefined, sortBy, sortOrder, hiddenColumns, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} onApply={applySavedView} />{canCreate && (
            <Link href="/contacts/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Contact
              </Button>
            </Link>
          )}</div>
        </div>
        <div className="flex justify-end"><TablePreferences tableClass="crm-contacts" columns={[{ key: 'contact', label: 'Contact' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'designation', label: 'Designation' }, { key: 'customer', label: 'Customer' }, { key: 'primary', label: 'Primary' }]} hidden={hiddenColumns} onHiddenChange={setHiddenColumns} /></div>
        <CustomFieldFilters entity="contacts" values={customFilters} onChange={(values) => { setCustomFilters(values); setPage(1); }} />

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search contacts..."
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
            value={isPrimary}
            onChange={(e) => {
              setIsPrimary(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Contacts</option>
            <option value="true">Primary Only</option>
            <option value="false">Secondary Only</option>
          </select>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="crm-contacts w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <SortableHeader column="firstName" dataColumn="contact" label="Contact" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <SortableHeader column="email" label="Email" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <SortableHeader column="phone" label="Phone" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <SortableHeader column="designation" label="Designation" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                  <th data-column="customer" className="px-4 py-3 text-left font-medium text-muted-foreground">Customer</th>
                  <SortableHeader column="isPrimary" label="Primary" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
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
                  data.items.map((contact) => (
                    <tr
                      key={contact._id}  
                      className="border-b border-border hover:bg-accent/50 transition-colors"
                    >
                      <td data-column="contact" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                            <User className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-card-foreground">
                              {contact.firstName} {contact.lastName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-column="email" className="px-4 py-3">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Mail className="h-3.5 w-3.5" />
                          {contact.email}
                        </span>
                      </td>
                      <td data-column="phone" className="px-4 py-3">
                        {contact.phone ? (
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" />
                            {contact.phone}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td data-column="designation" className="px-4 py-3 text-muted-foreground">
                        {contact.designation || '-'}
                      </td>
                      <td data-column="customer" className="px-4 py-3">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Building2 className="h-3.5 w-3.5" />
                          {contact.customerId ? 'View' : '-'}
                        </span>
                      </td>
                      <td data-column="primary" className="px-4 py-3">
                        {contact.isPrimary ? (
                          <Star className="h-5 w-5 fill-yellow-500 text-warning" />
                        ) : (
                          <Star className="h-5 w-5 text-muted-foreground" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {canUpdate && (
                            <Link href={`/contacts/${contact._id}`}>
                              <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(contact._id)}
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
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No contacts found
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
                {Math.min(page * limit, data.meta.total)} of {data.meta.total} contacts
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
