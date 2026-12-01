'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCustomer, useDeleteCustomer } from '@/hooks/useCustomers';
import { useAuthStore } from '@/stores/authStore';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import CommentThread from '@/components/comments/CommentThread';
import { useCreateNote, useDeleteNote, useEntityNotes } from '@/hooks/useNotes';
import { useEntityActivities } from '@/hooks/useActivities';
import { useFiles, useUploadFile } from '@/hooks/useFiles';
import { ArrowLeft, Pencil, Trash2, Mail, Phone, Globe, MapPin } from 'lucide-react';

export default function CustomerDetailPage() {
  const { formatDate } = useWorkspaceFormat();
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;
  const { data: customer, isLoading } = useCustomer(customerId);
  const { mutate: deleteCustomer, isPending: deleting } = useDeleteCustomer();
  const { hasPermission } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'contacts' | 'deals' | 'notes' | 'comments' | 'activity' | 'files'>('contacts');
  const [noteContent, setNoteContent] = useState('');
  const notesQuery = useEntityNotes('CUSTOMER', customerId);
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();
  const activityQuery = useEntityActivities(customerId);
  const filesQuery = useFiles({ entityType: 'CUSTOMER', entityId: customerId, limit: 100 });
  const uploadFile = useUploadFile();

  const canUpdate = hasPermission('customer.update');
  const canDelete = hasPermission('customer.delete');

  const handleDelete = () => {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    deleteCustomer(customerId, {
      onSuccess: () => router.push('/customers'),
    });
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!customer) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Customer not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/customers">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">{customer.name}</h2>
                {customer.industry && (
                  <Badge variant="secondary">{customer.industry}</Badge>
                )}
              </div>
              <p className="text-muted-foreground">
                Customer since {formatDate(customer.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canUpdate && (
              <Link href={`/customers/${customerId}/edit`}>
                <Button variant="outline">
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              </Link>
            )}
            {canDelete && (
              <Button variant="destructive" onClick={handleDelete} isLoading={deleting}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-4 w-4 text-brand" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm font-medium text-foreground">{customer.email || '—'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Phone className="h-4 w-4 text-brand" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="text-sm font-medium text-foreground">{customer.phone || '—'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Globe className="h-4 w-4 text-brand" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Website</p>
              <p className="text-sm font-medium text-foreground">
                {customer.website ? (
                  <a href={customer.website} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                    {customer.website}
                  </a>
                ) : (
                  '—'
                )}
              </p>
            </div>
          </div>

          {customer.address && (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 sm:col-span-2 lg:col-span-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <MapPin className="h-4 w-4 text-brand" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Address</p>
                <p className="text-sm font-medium text-foreground whitespace-pre-wrap">{customer.address}</p>
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="rounded-lg border border-border bg-card">
          <div className="flex border-b border-border">
            {(['contacts', 'deals', 'notes', 'comments', 'activity', 'files'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab
                    ? 'border-primary text-brand'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          <div className="p-6">
            {activeTab === 'contacts' && (
              <div className="text-sm text-muted-foreground">
                <p>Contacts for this customer will appear here.</p>
                <Link href={`/contacts?customerId=${customerId}`} className="text-brand hover:underline mt-2 inline-block">
                  View all contacts →
                </Link>
              </div>
            )}
            {activeTab === 'deals' && (
              <div className="text-sm text-muted-foreground">
                <p>Deals for this customer will appear here.</p>
                <Link href={`/deals?customerId=${customerId}`} className="text-brand hover:underline mt-2 inline-block">
                  View all deals →
                </Link>
              </div>
            )}
            {activeTab === 'notes' && (
              <div className="space-y-4">
                {hasPermission('note.create') && <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); const content = noteContent.trim(); if (!content || createNote.isPending) return; createNote.mutate({ content, entityType: 'CUSTOMER', entityId: customerId }, { onSuccess: () => setNoteContent('') }); }}>
                  <label htmlFor="customer-note" className="block text-sm font-medium text-foreground">Add a note</label>
                  <textarea id="customer-note" value={noteContent} onChange={(event) => setNoteContent(event.target.value)} maxLength={10000} rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder="Write an internal note…" />
                  {createNote.isError && <p role="alert" className="text-sm text-danger">Could not save this note. Please try again.</p>}
                  <div className="flex justify-end"><Button type="submit" disabled={!noteContent.trim() || createNote.isPending} isLoading={createNote.isPending}>Add note</Button></div>
                </form>}
                {notesQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading notes…</p> : notesQuery.isError ? <div role="alert" className="space-y-2 text-sm text-danger"><p>Notes could not be loaded.</p><Button variant="outline" size="sm" onClick={() => notesQuery.refetch()}>Retry</Button></div> : notesQuery.data?.length ? <ul className="space-y-3">{notesQuery.data.map((note) => <li key={note.id || note._id} className="rounded-lg border border-border bg-background p-3"><p className="whitespace-pre-wrap text-sm text-foreground">{note.content}</p><div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground"><time dateTime={note.createdAt}>{formatDate(note.createdAt)}</time>{hasPermission('note.delete') && (note.id || note._id) && <Button type="button" variant="ghost" size="sm" disabled={deleteNote.isPending} onClick={() => { if (confirm('Delete this note?')) deleteNote.mutate((note.id || note._id)!); }}>Delete</Button>}</div></li>)}</ul> : <p className="text-sm text-muted-foreground">No notes yet.</p>}
                {deleteNote.isError && <p role="alert" className="text-sm text-danger">Could not delete the note. Please try again.</p>}
              </div>
            )}
            {activeTab === 'comments' && (
              <CommentThread entityType="CUSTOMER" entityId={customerId} />
            )}
            {activeTab === 'activity' && (
              !hasPermission('activity.view') ? <p className="text-sm text-muted-foreground">You don’t have permission to view activity history.</p> : activityQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading activity…</p> : activityQuery.isError ? <div role="alert" className="space-y-2 text-sm text-danger"><p>Activity history could not be loaded.</p><Button variant="outline" size="sm" onClick={() => activityQuery.refetch()}>Retry</Button></div> : activityQuery.data?.length ? <ol className="space-y-3">{activityQuery.data.map((activity) => <li key={activity._id} className="border-l-2 border-primary/30 pl-3"><p className="text-sm text-foreground">{activity.message || activity.type.replaceAll('_', ' ').toLowerCase()}</p><time className="text-xs text-muted-foreground" dateTime={activity.createdAt}>{formatDate(activity.createdAt)}</time></li>)}</ol> : <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
            )}
            {activeTab === 'files' && (
              <div className="space-y-4">
                {hasPermission('file.create') && <label className="block text-sm font-medium text-foreground">Upload file<input type="file" disabled={uploadFile.isPending} className="mt-2 block w-full rounded-md border border-input bg-background p-2 text-sm" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const form = new FormData(); form.append('file', file); form.append('entityType', 'CUSTOMER'); form.append('entityId', customerId); uploadFile.mutate(form, { onSuccess: () => { event.target.value = ''; } }); }} /></label>}
                {uploadFile.isPending && <p className="text-sm text-muted-foreground">Uploading file…</p>}{uploadFile.isError && <p role="alert" className="text-sm text-danger">File upload failed. Please try again.</p>}
                {filesQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading files…</p> : filesQuery.isError ? <div role="alert" className="space-y-2 text-sm text-danger"><p>Files could not be loaded.</p><Button variant="outline" size="sm" onClick={() => filesQuery.refetch()}>Retry</Button></div> : filesQuery.data?.items.length ? <ul className="divide-y divide-border rounded-lg border border-border">{filesQuery.data.items.map((file) => <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span className="truncate">{file.originalName}</span><span className="text-xs text-muted-foreground">{formatDate(file.createdAt)}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No files attached.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
