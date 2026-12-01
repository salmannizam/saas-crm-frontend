'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useEmailTemplates, useEmailLogs, useDeleteEmailTemplate } from '@/hooks/useEmails';
import { useAuthStore } from '@/stores/authStore';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Mail, Plus, Trash2, Send, Clock, CheckCircle, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const STATUS_ICONS: Record<string, React.ReactNode> = {
    PENDING: <Clock className="h-4 w-4 text-warning" />,
    SENT: <CheckCircle className="h-4 w-4 text-success" />,
    SUPPRESSED: <XCircle className="h-4 w-4 text-warning" />,
    FAILED: <XCircle className="h-4 w-4 text-danger" />,
};

export default function EmailsPage() {
  const { formatDate } = useWorkspaceFormat();
    const { hasPermission } = useAuthStore();
    const searchParams = useSearchParams();
    const [activeTab, setActiveTab] = useState<'templates' | 'logs'>(searchParams.get('tab') === 'logs' ? 'logs' : 'templates');
    const [page, setPage] = useState(1);
    const limit = 10;

    const { data: templates, isLoading: templatesLoading, error: templatesError } = useEmailTemplates();
    const { data: logsData, isLoading: logsLoading, error: logsError } = useEmailLogs({ page, limit });
    const deleteTemplate = useDeleteEmailTemplate();

    const canCreate = hasPermission('email.template.create');
    const canDelete = hasPermission('email.template.delete');
    const canSend = hasPermission('email.template.send');

    const handleDeleteTemplate = (id: string) => {
        if (!confirm('Delete this template?')) return;
        deleteTemplate.mutate(id);
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">Emails</h2>
                        <p className="text-muted-foreground">Email templates and sending history</p>
                    </div>
                    {canCreate && activeTab === 'templates' && (
                        <Link href="/emails/templates/new">
                            <Button>
                                <Plus className="mr-2 h-4 w-4" />
                                New Template
                            </Button>
                        </Link>
                    )}
                </div>

                {(templatesError || logsError || deleteTemplate.error) && <p role="alert" className="text-sm text-danger">{(templatesError || logsError || deleteTemplate.error)?.message}</p>}
                {/* Tabs */}
                <div className="flex border-b border-border">
                    {(['templates', 'logs'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === tab
                                ? 'border-primary text-brand'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Templates */}
                {activeTab === 'templates' && (
                    <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/50">
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Subject</th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Variables</th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {templatesLoading ? (
                                        Array.from({ length: 3 }).map((_, i) => (
                                            <tr key={i} className="border-b border-border">
                                                <td colSpan={5} className="px-4 py-4">
                                                    <div className="h-8 rounded bg-muted animate-pulse" />
                                                </td>
                                            </tr>
                                        ))
                                    ) : templates && templates.length > 0 ? (
                                        templates.map((template) => (
                                            <tr key={template.id} className="border-b border-border hover:bg-accent/50 transition-colors">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Mail className="h-4 w-4 text-brand" />
                                                        <span className="font-medium text-card-foreground">{template.name}<span className="block text-xs font-normal text-muted-foreground">{template.code} · {template.type.toLowerCase()}</span></span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{template.subject}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-1">
                                                        {template.variables?.map((v) => (
                                                            <Badge key={v} variant="outline" className="text-[10px] px-2 py-0.5">{`{${v}}`}</Badge>
                                                        )) || '—'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge variant={template.isActive ? 'default' : 'secondary'} className="text-[10px] px-2 py-0.5">
                                                        {template.isActive ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {canSend && template.isActive && <Link href={`/emails/send?template=${template.id}`}>
                                                            <Button variant="ghost" size="icon">
                                                                <Send className="h-4 w-4" />
                                                            </Button>
                                                        </Link>}
                                                        {canDelete && (
                                                            <Button variant="ghost" size="icon" disabled={deleteTemplate.isPending} aria-label={`Delete ${template.name}`} onClick={() => handleDeleteTemplate(template.id)}>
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
                                                No templates found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table></div>
                        </div>
                    </div>
                )}

                {/* Logs */}
                {activeTab === 'logs' && (
                    <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/50">
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">To</th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Subject</th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Sent At</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logsLoading ? (
                                        Array.from({ length: 5 }).map((_, i) => (
                                            <tr key={i} className="border-b border-border">
                                                <td colSpan={4} className="px-4 py-4">
                                                    <div className="h-8 rounded bg-muted animate-pulse" />
                                                </td>
                                            </tr>
                                        ))
                                    ) : logsData?.items && logsData.items.length > 0 ? (
                                        logsData.items.map((log) => (
                                            <tr key={log.id} className="border-b border-border hover:bg-accent/50 transition-colors">
                                                <td className="px-4 py-3 text-foreground">{log.to}</td>
                                                <td className="px-4 py-3 text-muted-foreground">{log.subject}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        {STATUS_ICONS[log.status]}
                                                        <Badge
                                                            variant={log.status === 'SENT' ? 'default' : log.status === 'FAILED' ? 'destructive' : 'secondary'}
                                                            className="text-[10px] px-2 py-0.5"
                                                        >
                                                            {log.status}
                                                        </Badge>
                                                    </div>
                                                    {log.error && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{log.error}</p>}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground text-xs">
                                                    {log.sentAt ? formatDate(log.sentAt, true) : '—'}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                                                No email logs found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table></div>
                        </div>

                        {/* Pagination */}
                        {logsData?.meta && logsData.meta.totalPages > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
                                <p className="text-sm text-muted-foreground">
                                    Page {logsData.meta.page} of {logsData.meta.totalPages}
                                </p>
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 1}>
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page === logsData.meta.totalPages}>
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}