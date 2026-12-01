'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { usePublicSettings } from '@/hooks/useSettings';
import CustomFieldFilters from '@/components/customization/CustomFieldFilters';
import CsvExportButton from '@/components/customization/CsvExportButton';
import CsvImportButton from '@/components/customization/CsvImportButton';
import SavedViewsControl from '@/components/filters/SavedViewsControl';
import TablePreferences from '@/components/filters/TablePreferences';
import SortableHeader from '@/components/filters/SortableHeader';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useDeals, useUpdateDealStage, useDeleteDeal } from '@/hooks/useDeals';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Deal, DealStage } from '@/types/deal';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Table as TableIcon,
  Handshake,
  DollarSign,
  TrendingUp,
} from 'lucide-react';

const DEFAULT_DEAL_STAGES = ['NEW', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'].map((key) => ({ key, label: key, outcome: key === 'WON' ? 'won' as const : key === 'LOST' ? 'lost' as const : 'open' as const }));
const STAGE_COLORS: Record<string, string> = {
  NEW: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  QUALIFICATION: 'bg-info/10 text-info border-info/20',
  PROPOSAL: 'bg-info/10 text-info border-info/20',
  NEGOTIATION: 'bg-warning/10 text-warning border-warning/20',
  WON: 'bg-success/10 text-success border-success/20',
  LOST: 'bg-danger/10 text-danger border-danger/20',
};

export default function DealsPage() {
  const { data: workspace } = usePublicSettings();
  const dealStages = workspace?.customization?.dealStages || DEFAULT_DEAL_STAGES;
  const dealLabel = workspace?.customization?.labels.deals || 'Deals';
  const { formatDate, formatMoney } = useWorkspaceFormat();
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('kanban');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<DealStage | ''>('');
  const [customFilters, setCustomFilters] = useState<Record<string, string>>({});
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const limit = 10;
  const { data, isLoading } = useDeals({
    page,
    limit,
    search: search || undefined,
    stage: stageFilter || undefined,
    sortBy, sortOrder,
    ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])),
  });

  const updateStage = useUpdateDealStage();
  const deleteDeal = useDeleteDeal();

  const canCreate = isSuperAdmin() || hasPermission('deal.create');
  const canUpdate = isSuperAdmin() || hasPermission('deal.update');
  const canDelete = isSuperAdmin() || hasPermission('deal.delete');
  const canExport = hasPermission('deal.export');

  const handleStageChange = (id: string, stage: DealStage) => {
    updateStage.mutate({ id, stage });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this deal?')) {
      deleteDeal.mutate(id);
    }
  };
  const applySavedView = (filters: Record<string, unknown>) => {
    setSearch(typeof filters.search === 'string' ? filters.search : '');
    setStageFilter(typeof filters.stage === 'string' ? filters.stage as DealStage : '');
    setHiddenColumns(Array.isArray(filters.hiddenColumns) ? filters.hiddenColumns.filter((value): value is string => typeof value === 'string') : []);
    if (typeof filters.sortBy === 'string') setSortBy(filters.sortBy);
    if (filters.sortOrder === 'asc' || filters.sortOrder === 'desc') setSortOrder(filters.sortOrder);
    setCustomFilters(Object.fromEntries(Object.entries(filters).filter(([key]) => key.startsWith('customField_')).map(([key, value]) => [key.slice('customField_'.length), String(value)])));
    setPage(1);
  };
  const changeSort = (column: string) => { setSortOrder(sortBy === column && sortOrder === 'desc' ? 'asc' : 'desc'); setSortBy(column); setPage(1); };

  const dealsByStage = dealStages.reduce((acc, item) => {
    acc[item.key] = data?.items.filter((deal) => deal.stage === item.key) || [];
    return acc;
  }, {} as Record<string, Deal[]>);

  const totals = (deals: Deal[]) => {
    const grouped = deals.reduce<Record<string, number>>((result, deal) => {
      const code = deal.currency || 'Unknown';
      result[code] = (result[code] || 0) + (deal.value || 0);
      return result;
    }, {});
    return Object.entries(grouped).map(([code, value]) => code === 'Unknown' ? `${value} (currency unknown)` : formatMoney(value, code)).join(' · ') || '—';
  };
  const totalValue = totals(data?.items || []);
  const wonKeys = new Set(dealStages.filter((stage) => stage.outcome === 'won').map((stage) => stage.key));
  const wonValue = totals(data?.items.filter(d => wonKeys.has(d.stage)) || []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{dealLabel}</h2>
            <p className="text-muted-foreground">Manage your sales pipeline</p>
          </div>
          <div className="flex items-center gap-3">
            {canExport && <CsvExportButton endpoint="/deals/export.csv" filename="deals.csv" params={{ search: search || undefined, stage: stageFilter || undefined, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} />}
            {canCreate && <CsvImportButton entity="deals" label={dealLabel} />}
            <SavedViewsControl module="DEALS" filters={{ search: search || undefined, stage: stageFilter || undefined, sortBy, sortOrder, hiddenColumns, ...Object.fromEntries(Object.entries(customFilters).filter(([, value]) => value).map(([key, value]) => [`customField_${key}`, value])) }} onApply={applySavedView} />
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
              <Link href="/deals/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Deal
                </Button>
              </Link>
            )}
          </div>
        </div>
        {viewMode === 'table' && <div className="flex justify-end"><TablePreferences tableClass="crm-deals" columns={[{ key: 'title', label: 'Title' }, { key: 'customer', label: 'Customer' }, { key: 'stage', label: 'Stage' }, { key: 'value', label: 'Value' }, { key: 'probability', label: 'Probability' }, { key: 'owner', label: 'Owner' }]} hidden={hiddenColumns} onHiddenChange={setHiddenColumns} /></div>}
        <CustomFieldFilters entity="deals" values={customFilters} onChange={(values) => { setCustomFilters(values); setPage(1); }} />

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-brand">
                <Handshake className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Deals</p>
                <p className="text-xl font-bold text-card-foreground">{data?.meta?.total || 0}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10 text-success">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pipeline Value</p>
                <p className="text-xl font-bold text-card-foreground">{totalValue}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-info/10 text-info">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Won value on this page</p>
                <p className="text-xl font-bold text-card-foreground">{wonValue}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search deals..."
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
            value={stageFilter}
            onChange={(e) => {
              setStageFilter(e.target.value as DealStage | '');
              setPage(1);
            }}
          >
            <option value="">All Stages</option>
            {dealStages.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Table View */}
        {viewMode === 'table' && (
          <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="crm-deals w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <SortableHeader column="title" label="Title" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <th data-column="customer" className="px-4 py-3 text-left font-medium text-muted-foreground">Customer</th>
                    <SortableHeader column="stage" label="Stage" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="value" label="Value" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="probability" label="Probability" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
                    <SortableHeader column="ownerId" dataColumn="owner" label="Owner" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} className="px-4 py-3 text-left font-medium text-muted-foreground" />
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
                    data.items.map((deal) => (
                      <tr key={deal._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                        <td data-column="title" className="px-4 py-3">
                          <p className="font-medium text-card-foreground">{deal.title}</p>
                          {deal.description && (
                            <p className="text-xs text-muted-foreground truncate max-w-[200px]">{deal.description}</p>
                          )}
                        </td>
                        <td data-column="customer" className="px-4 py-3 text-muted-foreground">{deal.customerName || '-'}</td>
                        <td data-column="stage" className="px-4 py-3">
                          {canUpdate ? (
                            <select
                              value={deal.stage}
                              onChange={(e) => handleStageChange(deal._id, e.target.value as DealStage)}
                              className={`rounded-md border px-2 py-1 text-xs font-medium ${STAGE_COLORS[deal.stage]}`}
                            >
                              {dealStages.map((s) => (
                                <option key={s.key} value={s.key}>{s.label}</option>
                              ))}
                            </select>
                          ) : (
                            <Badge className={STAGE_COLORS[deal.stage] || 'bg-muted text-muted-foreground'}>{dealStages.find((s) => s.key === deal.stage)?.label || deal.stage}</Badge>
                          )}
                        </td>
                        <td data-column="value" className="px-4 py-3 text-muted-foreground">
                          {formatMoney(deal.value, deal.currency)}
                        </td>
                        <td data-column="probability" className="px-4 py-3 text-muted-foreground">
                          {deal.probability || 0}%
                        </td>
                        <td data-column="owner" className="px-4 py-3 text-muted-foreground">
                          {deal.ownerName || 'Unassigned'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {canUpdate && (
                              <Link href={`/deals/${deal._id}`}>
                                <Button variant="ghost" size="icon">
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              </Link>
                            )}
                            {canDelete && (
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(deal._id)}>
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
                        No deals found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table></div>
            </div>

            {data?.meta && data.meta.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, data.meta.total)} of {data.meta.total} deals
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
            {dealStages.map(({ key: stage, label }) => {
              const stageDeals = dealsByStage[stage] || [];
              const stageValue = totals(stageDeals);

              return (
                <div key={stage} className="min-w-[300px] flex-1">
                  <div className={`mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2 ${STAGE_COLORS[stage]}`}>
                    <span className="text-sm font-medium">{label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs">{stageValue}</span>
                      <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs">
                        {stageDeals.length}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {stageDeals.map((deal) => (
                      <div key={deal._id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-card-foreground">{deal.title}</p>
                            <p className="text-xs text-muted-foreground">{deal.customerName || 'No customer'}</p>
                          </div>
                          <div className="flex gap-1 ml-2">
                            {canUpdate && (
                              <Link href={`/deals/${deal._id}`}>
                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                  <Pencil className="h-3 w-3" />
                                </Button>
                              </Link>
                            )}
                          </div>
                        </div>
                        {deal.value && (
                          <p className="mt-2 text-sm font-medium text-brand">
                            {formatMoney(deal.value, deal.currency)}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-muted-foreground">
                            {deal.probability || 0}% probability
                          </span>
                          {canUpdate && (
                            <select
                              value={deal.stage}
                              onChange={(e) => handleStageChange(deal._id, e.target.value as DealStage)}
                              className="rounded border border-border bg-background px-2 py-0.5 text-xs"
                            >
                              {dealStages.map((s) => (
                                <option key={s.key} value={s.key}>{s.label}</option>
                              ))}
                            </select>
                          )}
                        </div>
                        {deal.expectedCloseDate && (
                          <p className="mt-2 text-xs text-muted-foreground">
                            Close: {formatDate(deal.expectedCloseDate)}
                          </p>
                        )}
                      </div>
                    ))}
                    {stageDeals.length === 0 && (
                      <div className="rounded-lg border border-dashed border-border p-4 text-center">
                        <p className="text-xs text-muted-foreground">No deals</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
