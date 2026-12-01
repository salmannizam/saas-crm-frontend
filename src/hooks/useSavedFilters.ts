import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { SavedFilter, CreateSavedFilterData } from '@/types/saved-filter';
import { QueryParams } from '@/types/common';

async function fetchSavedFilters(params?: QueryParams): Promise<SavedFilter[]> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/saved-filters?${searchParams.toString()}`);
  return res.data.data;
}

async function createSavedFilter(data: CreateSavedFilterData): Promise<SavedFilter> {
  const res = await api.post('/saved-filters', data);
  return res.data.data;
}

async function updateSavedFilter({ id, data }: { id: string; data: Partial<CreateSavedFilterData> }): Promise<SavedFilter> {
  const res = await api.put(`/saved-filters/${id}`, data);
  return res.data.data;
}

async function deleteSavedFilter(id: string): Promise<void> {
  await api.delete(`/saved-filters/${id}`);
}

const SAVED_FILTERS_KEYS = {
  all: ['saved-filters'] as const,
  list: (params?: QueryParams) => [...SAVED_FILTERS_KEYS.all, 'list', params] as const,
};

export function useSavedFilters(params?: QueryParams) {
  return useQuery({
    queryKey: SAVED_FILTERS_KEYS.list(params),
    queryFn: () => fetchSavedFilters(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useCreateSavedFilter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSavedFilter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SAVED_FILTERS_KEYS.all });
    },
  });
}

export function useDeleteSavedFilter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSavedFilter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SAVED_FILTERS_KEYS.all });
    },
  });
}

export function useUpdateSavedFilter() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: updateSavedFilter, onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_FILTERS_KEYS.all }) });
}
