import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Quotation, CreateQuotationData, UpdateQuotationData, QuotationStatus } from '@/types/quotation';
import { PaginatedResponse, QueryParams } from '@/types/common';

function normalizeQuotation(value: Quotation): Quotation {
  const reference = (input: unknown): string => typeof input === 'string' ? input : input && typeof input === 'object' && '_id' in input ? String(input._id) : '';
  return { ...value, customerId: reference(value.customerId), dealId: reference(value.dealId) || undefined };
}

async function fetchQuotations(params?: QueryParams): Promise<PaginatedResponse<Quotation>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/quotations?${searchParams.toString()}`);
  return {
    items: (res.data.data.items || []).map(normalizeQuotation),
    meta: res.data.data.meta || {},
  };
}

async function fetchQuotation(id: string): Promise<Quotation> {
  const res = await api.get(`/quotations/${id}`);
  return normalizeQuotation(res.data.data);
}

async function createQuotation(data: CreateQuotationData): Promise<Quotation> {
  const res = await api.post('/quotations', data);
  return normalizeQuotation(res.data.data);
}

async function updateQuotation(id: string, data: UpdateQuotationData): Promise<Quotation> {
  const res = await api.put(`/quotations/${id}`, data);
  return normalizeQuotation(res.data.data);
}

async function updateQuotationStatus(id: string, status: QuotationStatus): Promise<Quotation> {
  const res = await api.put(`/quotations/${id}/status`, { status });
  return normalizeQuotation(res.data.data);
}

async function deleteQuotation(id: string): Promise<void> {
  await api.delete(`/quotations/${id}`);
}

const QUOTATIONS_KEYS = {
  all: ['quotations'] as const,
  list: (params?: QueryParams) => [...QUOTATIONS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...QUOTATIONS_KEYS.all, 'detail', id] as const,
};

export function useQuotations(params?: QueryParams) {
  return useQuery({
    queryKey: QUOTATIONS_KEYS.list(params),
    queryFn: () => fetchQuotations(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useQuotation(id: string) {
  return useQuery({
    queryKey: QUOTATIONS_KEYS.detail(id),
    queryFn: () => fetchQuotation(id),
    enabled: !!id,
  });
}

export function useCreateQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createQuotation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUOTATIONS_KEYS.all });
    },
  });
}

export function useUpdateQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateQuotationData }) => updateQuotation(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUOTATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: QUOTATIONS_KEYS.detail(variables.id) });
    },
  });
}

export function useUpdateQuotationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: QuotationStatus }) => updateQuotationStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUOTATIONS_KEYS.all });
    },
  });
}

export function useDeleteQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteQuotation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUOTATIONS_KEYS.all });
    },
  });
}