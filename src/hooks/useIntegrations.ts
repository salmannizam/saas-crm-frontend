import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Integration, CreateIntegrationData, UpdateIntegrationData } from '@/types/integration';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchIntegrations(params?: QueryParams): Promise<PaginatedResponse<Integration>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/integrations?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchIntegrationStats(): Promise<{ totalIntegrations: number; activeIntegrations: number; totalLeads: number }> {
  const res = await api.get('/integrations/stats');
  return res.data.data;
}

async function fetchIntegration(id: string): Promise<Integration> {
  const res = await api.get(`/integrations/${id}`);
  return res.data.data;
}

async function createIntegration(data: CreateIntegrationData): Promise<Integration> {
  const res = await api.post('/integrations', data);
  return res.data.data;
}

async function updateIntegration(id: string, data: UpdateIntegrationData): Promise<Integration> {
  const res = await api.put(`/integrations/${id}`, data);
  return res.data.data;
}

async function deleteIntegration(id: string): Promise<void> {
  await api.delete(`/integrations/${id}`);
}

const INTEGRATIONS_KEYS = {
  all: ['integrations'] as const,
  list: (params?: QueryParams) => [...INTEGRATIONS_KEYS.all, 'list', params] as const,
  stats: () => [...INTEGRATIONS_KEYS.all, 'stats'] as const,
  detail: (id: string) => [...INTEGRATIONS_KEYS.all, 'detail', id] as const,
};

export function useIntegrations(params?: QueryParams) {
  return useQuery({
    queryKey: INTEGRATIONS_KEYS.list(params),
    queryFn: () => fetchIntegrations(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useIntegrationStats() {
  return useQuery({
    queryKey: INTEGRATIONS_KEYS.stats(),
    queryFn: fetchIntegrationStats,
    staleTime: 1000 * 60 * 5,
  });
}

export function useIntegration(id: string) {
  return useQuery({
    queryKey: INTEGRATIONS_KEYS.detail(id),
    queryFn: () => fetchIntegration(id),
    enabled: !!id,
  });
}

export function useCreateIntegration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createIntegration,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_KEYS.all });
    },
  });
}

export function useUpdateIntegration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateIntegrationData }) => updateIntegration(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_KEYS.detail(variables.id) });
    },
  });
}

export function useDeleteIntegration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteIntegration,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_KEYS.all });
    },
  });
}