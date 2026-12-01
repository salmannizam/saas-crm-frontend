'use client';

import { useState } from 'react';
import Link from 'next/link';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useTags, useDeleteTag } from '@/hooks/useTags';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Tag } from 'lucide-react';

const MODULE_OPTIONS = [
    'DASHBOARD', 'USERS', 'ROLES', 'LEADS', 'CUSTOMERS', 'CONTACTS',
    'DEALS', 'TASKS', 'FOLLOWUPS', 'NOTES', 'FILES', 'QUOTATIONS',
    'INVOICES', 'ACTIVITIES', 'NOTIFICATIONS', 'REPORTS', 'COMMENTS',
    'INTEGRATIONS', 'SAVED_FILTERS', 'TAGS', 'AUDIT_LOGS', 'COMPANY', 'SETTINGS', 'EMAILS'
];

export default function TagsPage() {

    const { hasPermission } = useAuthStore();
    const [search, setSearch] = useState('');
    const [moduleFilter, setModuleFilter] = useState('');
    const [page, setPage] = useState(1);
    const limit = 20;

    const { data, isLoading } = useTags({
        page,
        limit,
        search: search || undefined,
        module: moduleFilter || undefined,
    });

    const deleteTag = useDeleteTag();

    const canCreate = hasPermission('tag.create');
    const canUpdate = hasPermission('tag.update');
    const canDelete = hasPermission('tag.delete');

    const handleDelete = (id: string) => {
        if (!confirm('Delete this tag?')) return;
        deleteTag.mutate(id);
    };



    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">Tags</h2>
                        <p className="text-muted-foreground">Organize and categorize your data</p>
                    </div>
                    {canCreate && (
                        <Link href="/tags/new">
                            <Button>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Tag
                            </Button>
                        </Link>
                    )}
                </div>

                {/* Filters */}
                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search tags..."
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
                </div>

                {/* Table */}
                <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <div className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Records table" tabIndex={0}><table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border bg-muted/50">
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Color</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Modules</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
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
                                    data.items.map((tag) => (
                                        <tr key={tag._id} className="border-b border-border hover:bg-accent/50 transition-colors">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <Tag className="h-4 w-4 text-brand" />
                                                    <span className="font-medium text-card-foreground">{tag.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {tag.color ? (
                                                    <div className="flex items-center gap-2">
                                                        <div
                                                            className="h-5 w-5 rounded-full border border-border"
                                                            style={{ backgroundColor: tag.color }}
                                                        />
                                                        <span className="text-xs text-muted-foreground">{tag.color}</span>
                                                    </div>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {tag.modules?.map((mod) => (
                                                        <Badge key={mod} variant="outline" className="text-[10px] px-2 py-0.5">{mod}</Badge>
                                                    )) || '—'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant={tag.isActive ? 'default' : 'secondary'} className="text-[10px] px-2 py-0.5">
                                                    {tag.isActive ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-2">
                                                    {canUpdate && (
                                                        <Link href={`/tags/${tag._id}`}>
                                                            <Button variant="ghost" size="icon">
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                        </Link>
                                                    )}
                                                    {canDelete && (
                                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(tag._id)}>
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
                                            No tags found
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
