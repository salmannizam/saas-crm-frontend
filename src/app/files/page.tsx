'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState, useRef, ChangeEvent } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useFiles, useDeleteFile, useUploadFile, useStorageUsed } from '@/hooks/useFiles';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Search, Upload, Trash2, ChevronLeft, ChevronRight, FileText, Image as ImageIcon, FileSpreadsheet, File, Download, HardDrive } from 'lucide-react';

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return <ImageIcon className="h-5 w-5" />;
  if (mimeType.includes('pdf')) return <FileText className="h-5 w-5" />;
  if (mimeType.includes('sheet') || mimeType.includes('excel') || mimeType.includes('csv')) return <FileSpreadsheet className="h-5 w-5" />;
  return <File className="h-5 w-5" />;
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export default function FilesPage() {
  const { formatDate } = useWorkspaceFormat();
  const { hasPermission, isSuperAdmin } = useAuthStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('');
  const [entityId] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const limit = 20;
  const { data, isLoading } = useFiles({
    page,
    limit,
    search: search || undefined,
    entityType: entityType || undefined,
    entityId: entityId || undefined,
  });
  const { data: storage } = useStorageUsed();

  const uploadFile = useUploadFile();
  const deleteFile = useDeleteFile();

  const canCreate = isSuperAdmin() || hasPermission('file.create');
  const canDelete = isSuperAdmin() || hasPermission('file.delete');

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('entityType', entityType || 'general');
    formData.append('entityId', entityId || '');

    uploadFile.mutate(formData, {
      onSuccess: () => {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      },
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this file?')) {
      deleteFile.mutate(id);
    }
  };

  const handleDownload = (id: string) => {
    window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'}/files/${id}/download`, '_blank');
  };

  const storagePercent = storage ? (storage.totalSize / storage.limit) * 100 : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Files</h2>
            <p className="text-muted-foreground">Manage uploaded files and documents</p>
          </div>
          {canCreate && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelect}
                accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
              />
              <Button onClick={() => fileInputRef.current?.click()} isLoading={uploadFile.isPending}>
                <Upload className="mr-2 h-4 w-4" />
                Upload File
              </Button>
            </div>
          )}
        </div>

        {/* Storage Bar */}
        {storage && (
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-card-foreground">Storage Used</span>
              </div>
              <span className="text-sm text-muted-foreground">
                {formatFileSize(storage.totalSize)} of {formatFileSize(storage.limit)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted">
              <div
                className={`h-2 rounded-full transition-all ${
                  storagePercent > 90 ? 'bg-red-500' : storagePercent > 70 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(storagePercent, 100)}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{storage.totalFiles} files</p>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search files..."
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
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Entities</option>
            <option value="lead">Lead</option>
            <option value="customer">Customer</option>
            <option value="deal">Deal</option>
            <option value="task">Task</option>
            <option value="quotation">Quotation</option>
            <option value="invoice">Invoice</option>
          </select>
        </div>

        {/* Files Grid */}
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-32 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : data?.items && data.items.length > 0 ? (
            <>
              <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
                {data.items.map((file) => (
                  <div
                    key={file.id}
                    className="group relative rounded-lg border border-border bg-background p-4 hover:border-primary transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-brand">
                        {getFileIcon(file.mimeType)}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => handleDownload(file.id)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleDelete(file.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-danger" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="truncate text-sm font-medium text-card-foreground" title={file.originalName}>
                        {file.originalName}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatFileSize(file.size)}</span>
                        {file.entityType && (
                          <Badge variant="outline" className="text-xs capitalize">
                            {file.entityType}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(file.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {data.meta.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-3">
                  <p className="text-sm text-muted-foreground">
                    Showing {(page - 1) * limit + 1} to{' '}
                    {Math.min(page * limit, data.meta.total)} of {data.meta.total} files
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
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16">
              <File className="h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No files found</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}