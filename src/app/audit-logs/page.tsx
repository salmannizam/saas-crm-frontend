'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Search, ChevronLeft, ChevronRight, Eye, Pencil, Trash2, Plus, LogIn, LogOut, Download, Upload, Shield } from 'lucide-react';

const MODULE_OPTIONS = [
  'USERS', 'ROLES', 'LEADS', 'CUSTOMERS', 'CONTACTS', 'DEALS', 'TASKS',
  'FOLLOWUPS', 'NOTES', 'FILES', 'QUOTATIONS', 'INVOICES', 'SETTINGS',
  'INTEGRATIONS', 'TAGS', 'COMMENTS', 'AUDIT_LOGS'
];

const ACTION_ICONS: Record<string, React.ReactNode> = {
  CREATE: <Plus className="h-4 w-4" />,
  UPDATE: <Pencil className="h-4 w-4" />,
  DELETE: <Trash2 className="h-4 w-4" />,
  VIEW: <Eye className="h-4 w-4" />,
  LOGIN: <LogIn className="h-4 w-4" />,
  LOGOUT: <LogOut className="h-4 w-4" />,
  EXPORT: <Download className="h-4 w-4" />,
  IMPORT: <Upload className="h-4 w-4" />,
};

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-success/10 text-success',
  UPDATE: 'bg-warning/10 text-warning',
  DELETE: 'bg-danger/10 text-danger',
  VIEW: 'bg-info/10 text-info',
  LOGIN: 'bg-success/10 text-success',
  LOGOUT: 'bg-muted text-muted-foreground',
  EXPORT: 'bg-info/10 text-info',
  IMPORT: 'bg-info/10 text-info',
};

export default function AuditLogsPage() {
  const { formatDate } = useWorkspaceFormat();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, isError } = useAuditLogs({
    page,
    limit,
    search: search || undefined,
    module: moduleFilter || undefined,
    action: actionFilter || undefined,
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Shield className="h-5 w-5 text-brand" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Audit Logs</h2>
            <p className="text-muted-foreground">Security and compliance tracking</p>
          </div>
        </div>

        {isError && <p role="alert" className="text-danger">Audit logs could not be loaded. Refresh to try again.</p>}
        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search action, module, changed field or record ID"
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
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Modules</option>
            {MODULE_OPTIONS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Actions</option>
            {Object.keys(ACTION_ICONS).map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Action</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Module</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">User</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">IP Address</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Time</th>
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
                  data.items.map((log) => (
                    <tr key={log._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`flex h-7 w-7 items-center justify-center rounded-full ${ACTION_COLORS[log.action] || 'bg-muted text-muted-foreground'}`}>
                            {ACTION_ICONS[log.action] || <Shield className="h-3 w-3" />}
                          </div>
                          <Badge variant="outline" className="text-[10px] px-2 py-0.5">{log.action}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{log.module}</td>
                      <td className="px-4 py-3 text-foreground max-w-xs"><p>{log.description}</p>{log.metadata?.valuesRedacted && <details className="mt-2 text-xs"><summary className="cursor-pointer text-brand">Configuration changes</summary><p className="mt-2 text-muted-foreground">Credentials and free-text values are omitted. Target: {log.entityType} / {log.entityId}</p><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2">{JSON.stringify({ before: log.before, after: log.after }, null, 2)}</pre></details>}</td>
                      <td className="px-4 py-3 text-muted-foreground">{log.userName || 'System'}</td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{log.ipAddress || '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {formatDate(log.createdAt, true)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      {isError ? 'Audit logs unavailable' : 'No audit logs found'}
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
    </DashboardLayout>
  );
}
