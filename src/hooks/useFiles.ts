import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { FileItem, StorageUsed } from '@/types/file';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchFiles(params?: QueryParams): Promise<PaginatedResponse<FileItem>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/files?${searchParams.toString()}`);
  return {
    items: res.data.data,
    meta: res.data.meta,
  };
}

async function fetchStorageUsed(): Promise<StorageUsed> {
  const res = await api.get('/files/storage-used');
  return res.data.data;
}

async function fetchFile(id: string): Promise<FileItem> {
  const res = await api.get(`/files/${id}`);
  return res.data.data;
}

async function uploadFile(data: FormData): Promise<FileItem> {
  const res = await api.post('/files/upload', data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data.data;
}

async function deleteFile(id: string): Promise<void> {
  await api.delete(`/files/${id}`);
}

const FILES_KEYS = {
  all: ['files'] as const,
  list: (params?: QueryParams) => [...FILES_KEYS.all, 'list', params] as const,
  storage: () => [...FILES_KEYS.all, 'storage'] as const,
  detail: (id: string) => [...FILES_KEYS.all, 'detail', id] as const,
};

export function useFiles(params?: QueryParams) {
  return useQuery({
    queryKey: FILES_KEYS.list(params),
    queryFn: () => fetchFiles(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useStorageUsed() {
  return useQuery({
    queryKey: FILES_KEYS.storage(),
    queryFn: fetchStorageUsed,
    staleTime: 1000 * 60 * 5,
  });
}

export function useFile(id: string) {
  return useQuery({
    queryKey: FILES_KEYS.detail(id),
    queryFn: () => fetchFile(id),
    enabled: !!id,
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FILES_KEYS.all });
    },
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FILES_KEYS.all });
    },
  });
}