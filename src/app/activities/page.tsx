'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useActivities } from '@/hooks/useActivities';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Search, ChevronLeft, ChevronRight, FileText, CheckCircle, AlertCircle, Plus, Pencil, Trash2, MessageSquare, Upload, Settings, LogIn, LogOut, Eye, X } from 'lucide-react';

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  LEAD_CREATED: <Plus className="h-4 w-4" />,
  LEAD_UPDATED: <Pencil className="h-4 w-4" />,
  LEAD_STATUS_CHANGED: <CheckCircle className="h-4 w-4" />,
  LEAD_CONVERTED: <CheckCircle className="h-4 w-4" />,
  CUSTOMER_CREATED: <Plus className="h-4 w-4" />,
  CUSTOMER_UPDATED: <Pencil className="h-4 w-4" />,
  DEAL_CREATED: <Plus className="h-4 w-4" />,
  DEAL_UPDATED: <Pencil className="h-4 w-4" />,
  DEAL_STAGE_CHANGED: <CheckCircle className="h-4 w-4" />,
  TASK_CREATED: <Plus className="h-4 w-4" />,
  TASK_UPDATED: <Pencil className="h-4 w-4" />,
  TASK_STATUS_CHANGED: <CheckCircle className="h-4 w-4" />,
  CONTACT_CREATED: <Plus className="h-4 w-4" />,
  CONTACT_UPDATED: <Pencil className="h-4 w-4" />,
  NOTE_CREATED: <FileText className="h-4 w-4" />,
  COMMENT_CREATED: <MessageSquare className="h-4 w-4" />,
  FILE_UPLOADED: <Upload className="h-4 w-4" />,
  FILE_DELETED: <Trash2 className="h-4 w-4" />,
  USER_LOGIN: <LogIn className="h-4 w-4" />,
  USER_LOGOUT: <LogOut className="h-4 w-4" />,
  USER_CREATED: <Plus className="h-4 w-4" />,
  USER_UPDATED: <Pencil className="h-4 w-4" />,
  ROLE_CREATED: <Plus className="h-4 w-4" />,
  ROLE_UPDATED: <Pencil className="h-4 w-4" />,
  SETTINGS_UPDATED: <Settings className="h-4 w-4" />,
  INTEGRATION_CREATED: <Plus className="h-4 w-4" />,
};

const ACTIVITY_COLORS: Record<string, string> = {
  LEAD_CREATED: 'bg-info/10 text-info',
  LEAD_UPDATED: 'bg-warning/10 text-warning',
  LEAD_STATUS_CHANGED: 'bg-success/10 text-success',
  LEAD_CONVERTED: 'bg-success/10 text-success',
  CUSTOMER_CREATED: 'bg-info/10 text-info',
  CUSTOMER_UPDATED: 'bg-warning/10 text-warning',
  DEAL_CREATED: 'bg-info/10 text-info',
  DEAL_UPDATED: 'bg-warning/10 text-warning',
  DEAL_STAGE_CHANGED: 'bg-success/10 text-success',
  TASK_CREATED: 'bg-info/10 text-info',
  TASK_UPDATED: 'bg-warning/10 text-warning',
  TASK_STATUS_CHANGED: 'bg-success/10 text-success',
  CONTACT_CREATED: 'bg-info/10 text-info',
  CONTACT_UPDATED: 'bg-warning/10 text-warning',
  NOTE_CREATED: 'bg-info/10 text-info',
  COMMENT_CREATED: 'bg-info/10 text-info',
  FILE_UPLOADED: 'bg-info/10 text-info',
  FILE_DELETED: 'bg-danger/10 text-danger',
  USER_LOGIN: 'bg-success/10 text-success',
  USER_LOGOUT: 'bg-muted text-muted-foreground',
  USER_CREATED: 'bg-info/10 text-info',
  USER_UPDATED: 'bg-warning/10 text-warning',
  ROLE_CREATED: 'bg-info/10 text-info',
  ROLE_UPDATED: 'bg-warning/10 text-warning',
  SETTINGS_UPDATED: 'bg-warning/10 text-warning',
  INTEGRATION_CREATED: 'bg-info/10 text-info',
};

function getActivityLabel(type: string): string {
  return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
}

function getUserName(user: { firstName?: string; lastName?: string; email?: string } | string | undefined): string {
  if (!user) return 'System';
  if (typeof user === 'string') return user;
  return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'Unknown';
}

export default function ActivitiesPage() {
  const { formatDate } = useWorkspaceFormat();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedActivity, setSelectedActivity] = useState<import('@/types/activity').Activity | null>(null);
  const limit = 20;

  const { data, isLoading } = useActivities({
    page,
    limit,
    search: search || undefined,
    type: typeFilter || undefined,
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Activities</h2>
          <p className="text-muted-foreground">Track all system activities</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search activities..."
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
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            {Object.keys(ACTIVITY_ICONS).map((type) => (
              <option key={type} value={type}>{getActivityLabel(type)}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-16 rounded bg-muted animate-pulse" />
              ))}
            </div>
          ) : data?.items && data.items.length > 0 ? (
            <div className="overflow-x-auto">
              <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">User</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Entity</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Time</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((activity) => (
                    <tr
                      key={activity._id}
                      className="border-b border-border hover:bg-accent/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`flex h-7 w-7 items-center justify-center rounded-full ${ACTIVITY_COLORS[activity.type] || 'bg-muted text-muted-foreground'}`}>
                            {ACTIVITY_ICONS[activity.type] || <AlertCircle className="h-3.5 w-3.5" />}
                          </div>
                          <span className="font-medium text-card-foreground">{getActivityLabel(activity.type)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {getUserName(activity.userId)}
                      </td>
                      <td className="px-4 py-3">
                        {activity.entityType && (
                          <Badge variant="outline">{activity.entityType}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(activity.createdAt, true)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedActivity(activity)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No activities found
            </div>
          )}

          {/* Pagination */}
          {data?.meta && data.meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Page {data.meta.page} of {data.meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page === data.meta.totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {selectedActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 p-4">
          <div className="w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-semibold text-card-foreground">Activity Details</h3>
              <Button variant="ghost" size="icon" onClick={() => setSelectedActivity(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${ACTIVITY_COLORS[selectedActivity.type] || 'bg-muted text-muted-foreground'}`}>
                  {ACTIVITY_ICONS[selectedActivity.type] || <AlertCircle className="h-5 w-5" />}
                </div>
                <div>
                  <p className="font-medium text-card-foreground">{getActivityLabel(selectedActivity.type)}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(selectedActivity.createdAt, true)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md bg-muted/50 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">User</p>
                  <p className="text-sm font-medium text-card-foreground">{getUserName(selectedActivity.userId)}</p>
                  {selectedActivity.userId?.email && (
                    <p className="text-xs text-muted-foreground">{selectedActivity.userId.email}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Entity</p>
                  <p className="text-sm font-medium text-card-foreground">{selectedActivity.entityType || '-'}</p>
                  {selectedActivity.entityId && (
                    <p className="text-xs text-muted-foreground break-all">{selectedActivity.entityId}</p>
                  )}
                </div>
              </div>

              {selectedActivity.metadata && Object.keys(selectedActivity.metadata).length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Metadata</p>
                  <div className="rounded-md bg-muted/50 p-4 space-y-2">
                    {Object.entries(selectedActivity.metadata).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="text-sm text-muted-foreground">{key}</span>
                        <span className="text-sm font-medium text-card-foreground">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button onClick={() => setSelectedActivity(null)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}