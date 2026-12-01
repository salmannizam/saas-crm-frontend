import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Comment, CreateCommentData, UpdateCommentData } from '@/types/comment';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchComments(params?: QueryParams): Promise<PaginatedResponse<Comment>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/comments?${searchParams.toString()}`);
  return {
    items: res.data.data.comments,
    meta: res.data.data.meta,
  };
}

async function fetchEntityComments(entityType: string, entityId: string): Promise<PaginatedResponse<Comment>> {
  const res = await api.get(`/comments/entity/${entityType}/${entityId}`);
  return {
    items: res.data.data.comments,
    meta: res.data.data.meta,
  };
}



async function fetchCommentReplies(id: string): Promise<Comment[]> {
  const res = await api.get(`/comments/${id}/replies`);
  return res.data.data;
}

async function fetchComment(id: string): Promise<Comment> {
  const res = await api.get(`/comments/${id}`);
  return res.data.data;
}

async function createComment(data: CreateCommentData): Promise<Comment> {
  const res = await api.post('/comments', data);
  return res.data.data;
}

async function updateComment(id: string, data: UpdateCommentData): Promise<Comment> {
  const res = await api.put(`/comments/${id}`, data);
  return res.data.data;
}

async function deleteComment(id: string): Promise<void> {
  await api.delete(`/comments/${id}`);
}

const COMMENTS_KEYS = {
  all: ['comments'] as const,
  list: (params?: QueryParams) => [...COMMENTS_KEYS.all, 'list', params] as const,
  entity: (entityType: string, entityId: string) => [...COMMENTS_KEYS.all, 'entity', entityType, entityId] as const,
  detail: (id: string) => [...COMMENTS_KEYS.all, 'detail', id] as const,
  replies: (id: string) => [...COMMENTS_KEYS.all, 'replies', id] as const,
};

export function useComments(params?: QueryParams) {
  return useQuery({
    queryKey: COMMENTS_KEYS.list(params),
    queryFn: () => fetchComments(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useEntityComments(entityType: string, entityId: string) {
  return useQuery({
    queryKey: COMMENTS_KEYS.entity(entityType, entityId),
    queryFn: () => fetchEntityComments(entityType, entityId),
    enabled: !!entityType && !!entityId,
  });
}

export function useCommentReplies(id: string) {
  return useQuery({
    queryKey: COMMENTS_KEYS.replies(id),
    queryFn: () => fetchCommentReplies(id),
    enabled: !!id,
  });
}

export function useComment(id: string) {
  return useQuery({
    queryKey: COMMENTS_KEYS.detail(id),
    queryFn: () => fetchComment(id),
    enabled: !!id,
  });
}

export function useCreateComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createComment,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: COMMENTS_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: COMMENTS_KEYS.entity(variables.entityType, variables.entityId),
      });
    },
  });
}

export function useUpdateComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCommentData }) => updateComment(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: COMMENTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: COMMENTS_KEYS.detail(variables.id) });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COMMENTS_KEYS.all });
    },
  });
}