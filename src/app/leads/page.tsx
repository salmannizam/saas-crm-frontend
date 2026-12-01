'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useLeads, useUpdateLeadStatus, useDeleteLead } from '@/hooks/useLeads';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Lead, LeadStatus } from '@/types/lead';
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, LayoutGrid, Table as TableIcon, UserCircle } from 'lucide-react';
import { usePublicSettings } from '@/hooks/useSettings';
import CustomFieldFilters from '@/components/customization/CustomFieldFilters';
import CsvExportButton from '@/components/customization/CsvExportButton';
import CsvImportButton from '@/components/customization/CsvImportButton';
import SavedViewsControl from '@/components/filters/SavedViewsControl';
import TablePreferences from '@/components/filters/TablePreferences';
import SortableHeader from '@/components/filters/SortableHeader';

const DEFAULT_LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'].map((key) => ({ key, label: key, outcome: key === 'WON' ? 'won' as const : key === 'LOST' ? 'lost' as const : 'open' as const }));
const STATUS_COLORS: Record<string, string> = {
  NEW: 'bg-info/10 text-info border-info/20',
  CONTACTED: 'bg-warning/10 text-warning border-warning/20',
  QUALIFIED: 'bg-info/10 text-info border-info/20',
  PROPOSAL: 'bg-warning/10 text-warning border-warning/20',
  WON: 'bg-success/10 text-success border-success/20',
  LOST: 'bg-danger/10 text-danger border-danger/20',
};

export default function LeadsPage() {
  const { data: workspace } = usePublicSettings();
  const leadStatuses = workspace?.customization?.leadStatuses || DEFAULT_LEAD_STATUSES;
  const leadLabel = workspace?.customization?.labels.leads || 'Leads';
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | ''>('');
  const [customFilters, setCustomFilters] = useState<Record<string, string>>({});
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const limit = 10;
  const { data, isLoading } = useLeads({
    page,
    limit,
    search: search || undefined,
    status: statusFilter || undefined,
    sortBy, sortOrder,
    ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])),
  });

  const updateStatus = useUpdateLeadStatus();
  const deleteLead = useDeleteLead();

  const canCreate = isSuperAdmin() || hasPermission('lead.create');
  const canUpdate = isSuperAdmin() || hasPermission('lead.update');
  const canDelete = isSuperAdmin() || hasPermission('lead.delete');
  const canExport = hasPermission('lead.export');

  const handleStatusChange = (id: string, status: LeadStatus) => {
    updateStatus.mutate({ id, status });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this lead?')) {
      deleteLead.mutate(id);
    }
  };
  const applySavedView = (filters: Record<string, unknown>) => {
    setSearch(typeof filters.search === 'string' ? filters.search : '');
    setStatusFilter(typeof filters.status === 'string' ? filters.status as LeadStatus : '');
    setCustomFilters(Object.fromEntries(Object.entries(filters).filter(([key]) => key.startsWith('customField_')).map(([key, value]) => [key.slice('customField_'.length), String(value)])));
    setHiddenColumns(Array.isArray(filters.hiddenColumns) ? filters.hiddenColumns.filter((value): value is string => typeof value === 'string') : []);
    if (typeof filters.sortBy === 'string') setSortBy(filters.sortBy);
    if (filters.sortOrder === 'asc' || filters.sortOrder === 'desc') setSortOrder(filters.sortOrder);
    setPage(1);
  };
  const changeSort = (column: string) => { setSortOrder(sortBy === column && sortOrder === 'desc' ? 'asc' : 'desc'); setSortBy(column); setPage(1); };

  const leadsByStatus = leadStatuses.reduce((acc, item) => {
    acc[item.key] = data?.items.filter((lead) => lead.status === item.key) || [];
    return acc;
  }, {} as Record<string, Lead[]>);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{leadLabel}</h2>
            <p className="text-muted-foreground">Manage your sales leads</p>
          </div>
          <div className="flex items-center gap-3">
            {canUpdate && <Link href="/leads/duplicates" className="text-sm text-primary hover:underline">Review duplicates</Link>}
            {canExport && <CsvExportButton endpoint="/leads/export.csv" filename="leads.csv" params={{ search: search || undefined, status: statusFilter || undefined, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} />}
            {canCreate && <CsvImportButton entity="leads" label={leadLabel} />}
            <SavedViewsControl module="LEADS" filters={{ search: search || undefined, status: statusFilter || undefined, sortBy, sortOrder, hiddenColumns, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} onApply={applySavedView} />
            <TablePreferences tableClass="crm-leads" columns={[{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'company', label: 'Company' }, { key: 'status', label: 'Status' }, { key: 'assignedTo', label: 'Assigned' }]} hidden={hiddenColumns} onHiddenChange={setHiddenColumns} />
            <div className="flex rounded-md border border-border overflow-hidden">
              <button
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm ${viewMode === 'table' ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-accent'}`}
              >
                <TableIcon className="h-4 w-4" />
                Table
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm ${viewMode === 'kanban' ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-accent'}`}
              >
                <LayoutGrid className="h-4 w-4" />
                Kanban
              </button>
            </div>
            {canCreate && (
              <Link href="/leads/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Lead
                </Button>
              </Link>
            )}
          </div>
        </div>
        <CustomFieldFilters entity="leads" values={customFilters} onChange={(values) => { setCustomFilters(values); setPage(1); }} />

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search leads..."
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
              setStatusFilter(e.target.value as LeadStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            {leadStatuses.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Table View */}
        {viewMode === 'table' && (
          <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="crm-leads w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <SortableHeader column="name" label="Name" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="email" label="Email" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="company" label="Company" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="status" label="Status" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="assignedTo" label="Assigned" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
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
                    data.items.map((lead) => (
                      <tr key={lead._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                        <td data-column="name" className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                              <UserCircle className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="font-medium text-card-foreground">{lead.name}</p>
                              {lead.phone && <p className="text-xs text-muted-foreground">{lead.phone}</p>}
                            </div>
                          </div>
                        </td>
                        <td data-column="email" className="px-4 py-3 text-muted-foreground">{lead.email}</td>
                        <td data-column="company" className="px-4 py-3 text-muted-foreground">{lead.company || '-'}</td>
                        <td data-column="status" className="px-4 py-3">
                          {canUpdate ? (
                            <select
                              value={lead.status}
                              onChange={(e) => handleStatusChange(lead._id, e.target.value as LeadStatus)}
                              className={`rounded-md border px-2 py-1 text-xs font-medium ${STATUS_COLORS[lead.status]}`}
                            >
                              {leadStatuses.map((s) => (
                                <option key={s.key} value={s.key}>{s.label}</option>
                              ))}
                            </select>
                          ) : (
                            <Badge className={STATUS_COLORS[lead.status] || 'bg-muted text-muted-foreground'}>{leadStatuses.find((s) => s.key === lead.status)?.label || lead.status}</Badge>
                          )}
                        </td>
                        <td data-column="assignedTo" className="px-4 py-3 text-muted-foreground">
                          {lead.assignedToName || 'Unassigned'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {canUpdate && (
                              <Link href={`/leads/${lead._id}`}>
                                <Button variant="ghost" size="icon">
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              </Link>
                            )}
                            {canDelete && (
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(lead._id)}>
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
                        No leads found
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
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, data.meta.total)} of {data.meta.total} leads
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
        )}

        {/* Kanban View */}
        {viewMode === 'kanban' && (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {leadStatuses.map(({ key: status, label }) => (
              <div key={status} className="min-w-[280px] flex-1">
                <div className={`mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2 ${STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
                  <span className="text-sm font-medium">{label}</span>
                  <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs">
                    {leadsByStatus[status]?.length || 0}
                  </span>
                </div>
                <div className="space-y-3">
                  {leadsByStatus[status]?.map((lead) => (
                    <div key={lead._id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-card-foreground">{lead.name}</p>
                          <p className="text-xs text-muted-foreground">{lead.email}</p>
                        </div>
                        <div className="flex gap-1 ml-2">
                          {canUpdate && (
                            <Link href={`/leads/${lead._id}`}>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <Pencil className="h-3 w-3" />
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                      {lead.company && (
                        <p className="mt-2 text-xs text-muted-foreground">{lead.company}</p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-muted-foreground">
                          {lead.assignedToName || 'Unassigned'}
                        </span>
                        {canUpdate && (
                          <select
                            value={lead.status}
                            onChange={(e) => handleStatusChange(lead._id, e.target.value as LeadStatus)}
                            className="rounded border border-border bg-background px-2 py-1 text-xs"
                          >
                            {leadStatuses.map((s) => (
                              <option key={s.key} value={s.key}>{s.label}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!leadsByStatus[status] || leadsByStatus[status].length === 0) && (
                    <div className="rounded-lg border border-dashed border-border p-4 text-center">
                      <p className="text-xs text-muted-foreground">No leads</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
