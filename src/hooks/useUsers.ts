import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { UserListItem, CreateUserData, UpdateUserData } from '@/types/user';
import { PaginatedResponse, QueryParams } from '@/types/common';
import { useAuthStore } from '@/stores/authStore';

async function fetchUsers(params?: QueryParams): Promise<PaginatedResponse<UserListItem>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/users?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchUser(id: string): Promise<UserListItem> {
  const res = await api.get(`/users/${id}`);
  return res.data.data;
}

async function createUser(data: CreateUserData): Promise<UserListItem> {
  const res = await api.post('/users', data);
  return res.data.data;
}

async function updateUser(id: string, data: UpdateUserData): Promise<UserListItem> {
  const res = await api.put(`/users/${id}`, data);
  return res.data.data;
}

async function deleteUser(id: string): Promise<void> {
  await api.delete(`/users/${id}`);
}

const USERS_KEYS = {
  all: ['users'] as const,
  list: (params?: QueryParams) => [...USERS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...USERS_KEYS.all, 'detail', id] as const,
};

export function useUsers(params?: QueryParams, enabled = true) {
  return useQuery({
    queryKey: USERS_KEYS.list(params),
    queryFn: () => fetchUsers(params),
    enabled,
    staleTime: 1000 * 60 * 2,
  });
}

export function useUser(id: string) {
  return useQuery({
    queryKey: USERS_KEYS.detail(id),
    queryFn: () => fetchUser(id),
    enabled: !!id,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USERS_KEYS.all });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const currentUser = useAuthStore((state) => state.user);
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserData }) => updateUser(id, data),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: USERS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: USERS_KEYS.detail(variables.id) });
      if (currentUser?.id === variables.id) {
        setUser({ ...currentUser, ...updated, id: updated._id, _id: updated._id });
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      }
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USERS_KEYS.all });
    },
  });
}
