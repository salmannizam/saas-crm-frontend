import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { FollowUp, CreateFollowUpData, UpdateFollowUpData, FollowUpStatus } from '@/types/followup';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchFollowUps(params?: QueryParams): Promise<PaginatedResponse<FollowUp>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/follow-ups?${searchParams.toString()}`);
  return {
    items: res.data.data.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchFollowUp(id: string): Promise<FollowUp> {
  const res = await api.get(`/follow-ups/${id}`);
  return res.data.data;
}

async function createFollowUp(data: CreateFollowUpData): Promise<FollowUp> {
  const res = await api.post('/follow-ups', data);
  return res.data.data;
}

async function updateFollowUp(id: string, data: UpdateFollowUpData): Promise<FollowUp> {
  const res = await api.put(`/follow-ups/${id}`, data);
  return res.data.data;
}

async function updateFollowUpStatus(id: string, status: FollowUpStatus): Promise<FollowUp> {
  const res = await api.put(`/follow-ups/${id}/status`, { status });
  return res.data.data;
}

async function deleteFollowUp(id: string): Promise<void> {
  await api.delete(`/follow-ups/${id}`);
}

const FOLLOWUPS_KEYS = {
  all: ['follow-ups'] as const,
  list: (params?: QueryParams) => [...FOLLOWUPS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...FOLLOWUPS_KEYS.all, 'detail', id] as const,
};

export function useFollowUps(params?: QueryParams) {
  return useQuery({
    queryKey: FOLLOWUPS_KEYS.list(params),
    queryFn: () => fetchFollowUps(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useFollowUp(id: string) {
  return useQuery({
    queryKey: FOLLOWUPS_KEYS.detail(id),
    queryFn: () => fetchFollowUp(id),
    enabled: !!id,
  });
}

export function useCreateFollowUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createFollowUp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FOLLOWUPS_KEYS.all });
    },
  });
}

export function useUpdateFollowUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateFollowUpData }) => updateFollowUp(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: FOLLOWUPS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: FOLLOWUPS_KEYS.detail(variables.id) });
    },
  });
}

export function useUpdateFollowUpStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: FollowUpStatus }) => updateFollowUpStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FOLLOWUPS_KEYS.all });
    },
  });
}

export function useDeleteFollowUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteFollowUp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FOLLOWUPS_KEYS.all });
    },
  });
}