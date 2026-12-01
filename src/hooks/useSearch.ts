import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { SearchResult } from '@/types/search';
import { usePublicSettings } from './useSettings';

const sources = [
  ['leads', 'lead.view', 'LEAD', 'LEADS'], ['customers', 'customer.view', 'CUSTOMER', 'CUSTOMERS'],
  ['contacts', 'contact.view', 'CONTACT', 'CONTACTS'], ['deals', 'deal.view', 'DEAL', 'DEALS'],
  ['tasks', 'task.view', 'TASK', 'TASKS'], ['quotations', 'quotation.view', 'QUOTATION', 'QUOTATIONS'],
  ['invoices', 'invoice.view', 'INVOICE', 'INVOICES'], ['users', 'user.view', 'USER', 'USERS'],
] as const;

export function useGlobalSearch(query: string, open = true) {
  const user = useAuthStore(state => state.user); const { data: settings } = usePublicSettings();
  const value = query.trim().slice(0, 100); const [debounced, setDebounced] = useState('');
  useEffect(() => { const timer = setTimeout(() => setDebounced(value), 300); return () => clearTimeout(timer); }, [value]);
  const permissions = user?.permissions || [];
  const enabled = sources.filter(([, permission, , module]) => permissions.includes(permission) && settings?.modules?.[module] === true);
  const search = useQuery({
    queryKey: ['search', user?.tenantId, user?.id, enabled.map(([path]) => path).join(','), debounced],
    queryFn: async ({ signal }) => {
      const responses = await Promise.allSettled(enabled.map(async ([path, , type]) => {
        const response = await api.get(`/${path}`, { params: { search: debounced, limit: 3 }, signal });
        const body = response.data.data;
        const rows = body?.items || body?.[path] || (Array.isArray(body) ? body : []);
        return rows.filter((row: { _id: string }) => /^[a-f0-9]{24}$/i.test(row._id)).map((row: { _id: string; name?: string; title?: string; firstName?: string; lastName?: string; email?: string; company?: string; invoiceNumber?: string; quotationNumber?: string }) => ({
          id: row._id, type, title: row.name || row.title || row.invoiceNumber || row.quotationNumber || `${row.firstName || ''} ${row.lastName || ''}`.trim() || type,
          subtitle: row.email || row.company || '', url: `/${path}/${row._id}`,
        } as SearchResult));
      }));
      const unavailable = responses.filter(result => result.status === 'rejected');
      if (enabled.length && unavailable.length === enabled.length) throw new Error('Search is temporarily unavailable');
      return { items: responses.flatMap(result => result.status === 'fulfilled' ? result.value : []), partial: unavailable.length > 0 };
    },
    enabled: open && value.length >= 2 && debounced === value && !!user?.tenantId,
    staleTime: 30000, retry: false,
  });
  return { ...search, waiting: value.length >= 2 && (debounced !== value || search.isFetching), data: debounced === value ? search.data : undefined };
}
