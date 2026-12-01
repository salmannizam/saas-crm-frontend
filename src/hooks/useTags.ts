import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Tag, CreateTagData, UpdateTagData } from '@/types/tag';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchTags(params?: QueryParams): Promise<PaginatedResponse<Tag>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/tags?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchModuleTags(module: string): Promise<Tag[]> {
  const res = await api.get(`/tags/module/${module}`);
  return res.data.data;
}

async function fetchTag(id: string): Promise<Tag> {
  const res = await api.get(`/tags/${id}`);
  return res.data.data;
}

async function createTag(data: CreateTagData): Promise<Tag> {
  const res = await api.post('/tags', data);
  return res.data.data;
}

async function updateTag(id: string, data: UpdateTagData): Promise<Tag> {
  const res = await api.put(`/tags/${id}`, data);
  return res.data.data;
}

async function deleteTag(id: string): Promise<void> {
  await api.delete(`/tags/${id}`);
}

const TAGS_KEYS = {
  all: ['tags'] as const,
  list: (params?: QueryParams) => [...TAGS_KEYS.all, 'list', params] as const,
  module: (module: string) => [...TAGS_KEYS.all, 'module', module] as const,
  detail: (id: string) => [...TAGS_KEYS.all, 'detail', id] as const,
};

export function useTags(params?: QueryParams) {
  return useQuery({
    queryKey: TAGS_KEYS.list(params),
    queryFn: () => fetchTags(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useModuleTags(module: string) {
  return useQuery({
    queryKey: TAGS_KEYS.module(module),
    queryFn: () => fetchModuleTags(module),
    enabled: !!module,
  });
}

export function useTag(id: string) {
  return useQuery({
    queryKey: TAGS_KEYS.detail(id),
    queryFn: () => fetchTag(id),
    enabled: !!id,
  });
}

export function useCreateTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEYS.all });
    },
  });
}

export function useUpdateTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTagData }) => updateTag(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TAGS_KEYS.detail(variables.id) });
    },
  });
}

export function useDeleteTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TAGS_KEYS.all });
    },
  });
}