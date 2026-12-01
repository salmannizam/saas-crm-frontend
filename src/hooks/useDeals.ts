import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Deal, CreateDealData, UpdateDealData, DealStage } from '@/types/deal';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchDeals(params?: QueryParams): Promise<PaginatedResponse<Deal>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/deals?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchDeal(id: string): Promise<Deal> {
  const res = await api.get(`/deals/${id}`);
  return res.data.data;
}

async function createDeal(data: CreateDealData): Promise<Deal> {
  const res = await api.post('/deals', data);
  return res.data.data;
}

async function updateDeal(id: string, data: UpdateDealData): Promise<Deal> {
  const res = await api.put(`/deals/${id}`, data);
  return res.data.data;
}

async function updateDealStage(id: string, stage: DealStage): Promise<Deal> {
  const res = await api.put(`/deals/${id}/stage`, { stage });
  return res.data.data;
}

async function deleteDeal(id: string): Promise<void> {
  await api.delete(`/deals/${id}`);
}

const DEALS_KEYS = {
  all: ['deals'] as const,
  list: (params?: QueryParams) => [...DEALS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...DEALS_KEYS.all, 'detail', id] as const,
};

export function useDeals(params?: QueryParams) {
  return useQuery({
    queryKey: DEALS_KEYS.list(params),
    queryFn: () => fetchDeals(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: DEALS_KEYS.detail(id),
    queryFn: () => fetchDeal(id),
    enabled: !!id,
  });
}

export function useCreateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDeal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEALS_KEYS.all });
    },
  });
}

export function useUpdateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateDealData }) => updateDeal(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: DEALS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: DEALS_KEYS.detail(variables.id) });
    },
  });
}

export function useUpdateDealStage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: DealStage }) => updateDealStage(id, stage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEALS_KEYS.all });
    },
  });
}

export function useDeleteDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteDeal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEALS_KEYS.all });
    },
  });
}