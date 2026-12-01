'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useIntegrations, useDeleteIntegration, useIntegrationStats } from '@/hooks/useIntegrations';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { FaFacebook, FaLinkedin } from 'react-icons/fa';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plug,
  Activity,
  Users,
  Globe,
  Mail,
  Webhook,
} from 'lucide-react';

const PROVIDER_ICONS: Record<string, React.ReactNode> = {
  meta: <FaFacebook className="h-5 w-5" />,
  google: <Mail className="h-5 w-5" />,
  linkedin: <FaLinkedin className="h-5 w-5" />,
  custom: <Webhook className="h-5 w-5" />,
};

const PROVIDER_LABELS: Record<string, string> = {
  meta: 'Meta (Facebook)',
  google: 'Google Ads',
  linkedin: 'LinkedIn',
  custom: 'Custom Webhook',
};

export default function IntegrationsPage() {
  const { formatDate } = useWorkspaceFormat();
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');

  const limit = 10;
  const { data, isLoading } = useIntegrations({
    page,
    limit,
    search: search || undefined,
    provider: providerFilter || undefined,
  });
  const { data: stats } = useIntegrationStats();

  const deleteIntegration = useDeleteIntegration();

  const canCreate = isSuperAdmin() || hasPermission('integration.create');
  const canUpdate = isSuperAdmin() || hasPermission('integration.update');
  const canDelete = isSuperAdmin() || hasPermission('integration.delete');

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this integration?')) {
      deleteIntegration.mutate(id);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Integrations</h2>
            <p className="text-muted-foreground">Connect external services to your CRM</p>
          </div>
          {canCreate && (
            <Link href="/integrations/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Integration
              </Button>
            </Link>
          )}
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-brand">
                <Plug className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Integrations</p>
                <p className="text-xl font-bold text-card-foreground">{stats?.totalIntegrations || 0}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10 text-success">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active</p>
                <p className="text-xl font-bold text-card-foreground">{stats?.activeIntegrations || 0}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-info/10 text-info">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Leads Generated</p>
                <p className="text-xl font-bold text-card-foreground">{stats?.totalLeads || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search integrations..."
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
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Providers</option>
            <option value="meta">Meta</option>
            <option value="google">Google</option>
            <option value="linkedin">LinkedIn</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Integration</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Provider</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Assignment</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Leads</th>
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
                  data.items.map((integration) => (
                    <tr key={integration._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand">
                            {PROVIDER_ICONS[integration.provider] || <Globe className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="font-medium text-card-foreground">{integration.name}</p>
                            {integration.stats?.lastSyncAt && (
                              <p className="text-xs text-muted-foreground">
                                Last sync: {formatDate(integration.stats.lastSyncAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {PROVIDER_LABELS[integration.provider] || integration.provider}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                          {integration.assignmentMode?.replace('_', ' ') || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {integration.stats?.totalLeads || 0}
                      </td>
                      <td className="px-4 py-3">
                        {integration.isActive ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {canUpdate && (
                            <Link href={`/integrations/${integration._id}`}>
                              <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          {canDelete && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(integration._id)}>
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
                      No integrations found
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
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, data.meta.total)} of {data.meta.total} integrations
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

        {/* Webhook URLs */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-card-foreground">Webhook Endpoints</h3>
          <div className="space-y-3">
            {(data?.items || []).filter((item) => ['GOOGLE', 'WEBHOOK'].includes(item.provider)).map((item) => ({ name: item.name, path: `/integrations/webhooks/${item._id}` })).map((webhook) => (
              <div key={webhook.path} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
                <div>
                  <p className="text-sm font-medium text-card-foreground">{webhook.name}</p>
                  <code className="text-xs text-muted-foreground">
                    POST {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'}{webhook.path}
                  </code>
                </div>
                <Badge variant="outline">Verified requests only</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}