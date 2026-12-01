'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useFollowUps, useUpdateFollowUpStatus, useDeleteFollowUp } from '@/hooks/useFollowUps';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { FollowUpStatus } from '@/types/followup';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  Clock,
  CheckCircle,
  XCircle,
  UserCircle,
} from 'lucide-react';

const FOLLOWUP_STATUSES: FollowUpStatus[] = ['PENDING', 'COMPLETED', 'MISSED'];

const STATUS_COLORS: Record<FollowUpStatus, string> = {
  PENDING: 'bg-warning/10 text-warning border-warning/20',
  COMPLETED: 'bg-success/10 text-success border-success/20',
  MISSED: 'bg-danger/10 text-danger border-danger/20',
};

const STATUS_ICONS: Record<FollowUpStatus, React.ReactNode> = {
  PENDING: <Clock className="h-3.5 w-3.5" />,
  COMPLETED: <CheckCircle className="h-3.5 w-3.5" />,
  MISSED: <XCircle className="h-3.5 w-3.5" />,
};

export default function FollowUpsPage() {
  const { formatDate } = useWorkspaceFormat();
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FollowUpStatus | ''>('');

  const limit = 20;
  const { data, isLoading } = useFollowUps({
    page,
    limit,
    search: search || undefined,
    status: statusFilter || undefined,
  });

  const updateStatus = useUpdateFollowUpStatus();
  const deleteFollowUp = useDeleteFollowUp();

  const canCreate = isSuperAdmin() || hasPermission('followup.create');
  const canUpdate = isSuperAdmin() || hasPermission('followup.update');
  const canDelete = isSuperAdmin() || hasPermission('followup.delete');

  const handleStatusChange = (id: string, status: FollowUpStatus) => {
    updateStatus.mutate({ id, status });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this follow-up?')) {
      deleteFollowUp.mutate(id);
    }
  };

  const isOverdue = (date: string, status: FollowUpStatus) => {
    return status === 'PENDING' && new Date(date) < new Date();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Follow-ups</h2>
            <p className="text-muted-foreground">Track and manage follow-up activities</p>
          </div>
          {canCreate && (
            <Link href="/follow-ups/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Follow-up
              </Button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search follow-ups..."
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
              setStatusFilter(e.target.value as FollowUpStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            {FOLLOWUP_STATUSES.map((s) => (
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
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Title</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Follow-up Date</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Assigned</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Related To</th>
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
                  data.items.map((followUp) => (
                    <tr
                      key={followUp._id}
                      className={`border-b border-border hover:bg-accent/50 transition-colors ${
                        isOverdue(followUp.followUpDate, followUp.status) ? 'bg-red-500/5' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                            <CalendarCheck className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-card-foreground">{followUp.title}</p>
                            {followUp.notes && (
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">{followUp.notes}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`flex items-center gap-1.5 ${isOverdue(followUp.followUpDate, followUp.status) ? 'text-danger font-medium' : 'text-muted-foreground'}`}>
                          <Clock className="h-3.5 w-3.5" />
                          {formatDate(followUp.followUpDate, true)}
                          {isOverdue(followUp.followUpDate, followUp.status) && (
                            <Badge variant="destructive" className="text-xs">Overdue</Badge>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {canUpdate ? (
                          <select
                            value={followUp.status}
                            onChange={(e) => handleStatusChange(followUp._id, e.target.value as FollowUpStatus)}
                            className={`rounded-md border px-2 py-1 text-xs font-medium ${STATUS_COLORS[followUp.status]}`}
                          >
                            {FOLLOWUP_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <Badge className={STATUS_COLORS[followUp.status]}>
                            <span className="flex items-center gap-1">
                              {STATUS_ICONS[followUp.status]}
                              {followUp.status}
                            </span>
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <UserCircle className="h-3.5 w-3.5" />
                          {followUp.assignedToName || 'Unassigned'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {followUp.entityType && followUp.entityId ? (
                          <Badge variant="outline" className="text-xs capitalize">
                            {followUp.entityType}
                          </Badge>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {canUpdate && (
                            <Link href={`/follow-ups/${followUp._id}`}>
                              <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(followUp._id)}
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
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      No follow-ups found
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
                {Math.min(page * limit, data.meta.total)} of {data.meta.total} follow-ups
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