import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { AuditLog } from '@/types/audit-log';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchAuditLogs(params?: QueryParams): Promise<PaginatedResponse<AuditLog>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/audit-logs?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchAuditLog(id: string): Promise<AuditLog> {
  const res = await api.get(`/audit-logs/${id}`);
  return res.data.data;
}

const AUDIT_LOGS_KEYS = {
  all: ['audit-logs'] as const,
  list: (params?: QueryParams) => [...AUDIT_LOGS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...AUDIT_LOGS_KEYS.all, 'detail', id] as const,
};

export function useAuditLogs(params?: QueryParams) {
  return useQuery({
    queryKey: AUDIT_LOGS_KEYS.list(params),
    queryFn: () => fetchAuditLogs(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useAuditLog(id: string) {
  return useQuery({
    queryKey: AUDIT_LOGS_KEYS.detail(id),
    queryFn: () => fetchAuditLog(id),
    enabled: !!id,
  });
}