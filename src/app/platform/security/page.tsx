'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import PlatformLayout from '@/components/platform/PlatformLayout';

type Event = { _id: string; createdAt: string; accountId?: string; tenantId?: string; action?: string; outcome?: string; method?: string; route?: string; statusCode?: number; ipAddress?: string; userAgent?: string; requestId?: string };
export default function SecurityPage() {
  const { formatDate } = useWorkspaceFormat();
  const [kind, setKind] = useState('authentication');
  const [page, setPage] = useState(1);
  const events = useQuery({ queryKey: ['platform', 'security', kind, page], queryFn: async () => (await api.get(`/platform/security/${kind}`, { params: { page, limit: 50 } })).data.data as { items: Event[]; total: number }, retry: false });
  return <PlatformLayout><div className="space-y-5"><h1 className="text-2xl font-semibold">Security history</h1><p className="text-sm text-muted-foreground">Login attempts and API changes, including source IP and outcome. Passwords, tokens, and request bodies are excluded.</p><div className="flex gap-3">{['authentication', 'requests'].map(value => <button className="rounded border px-3 py-2" key={value} onClick={() => { setKind(value); setPage(1); }} aria-pressed={kind === value}>{value === 'authentication' ? 'Authentication' : 'API changes'}</button>)}</div>{events.isError && <p role="alert">Unable to load security history. Platform administrator access is required.</p>}{events.isLoading && <p>Loading…</p>}<div className="space-y-3">{events.data?.items.map(event => <article key={event._id} className="rounded border border-border bg-card p-4"><div className="flex flex-wrap justify-between gap-2"><strong>{event.action || `${event.method} ${event.route}`}</strong><span>{event.outcome || event.statusCode}</span></div><p className="text-sm">IP: {event.ipAddress || 'Not recorded'} · {formatDate(event.createdAt, true)}</p><p className="break-all text-xs text-muted-foreground">Account: {event.accountId || 'Unauthenticated'}{event.tenantId && ` · Company: ${event.tenantId}`}{event.requestId && ` · Request: ${event.requestId}`}</p><p className="break-all text-xs text-muted-foreground">{event.userAgent}</p></article>)}{events.data?.items.length === 0 && <p>No events recorded.</p>}</div><div className="flex gap-4"><button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page}</span><button disabled={!events.data || page * 50 >= events.data.total} onClick={() => setPage(p => p + 1)}>Next</button></div></div></PlatformLayout>;
}
