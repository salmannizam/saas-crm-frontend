import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { Role, CreateRoleData, UpdateRoleData } from '@/types/role';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchRoles(params?: QueryParams): Promise<PaginatedResponse<Role>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/roles?${searchParams.toString()}`);
  return res.data.data;
}

async function fetchRole(id: string): Promise<Role> {
  const res = await api.get(`/roles/${id}`);
  return res.data.data;
}

async function createRole(data: CreateRoleData): Promise<Role> {
  const res = await api.post('/roles', data);
  return res.data.data;
}

async function updateRole(id: string, data: UpdateRoleData): Promise<Role> {
  const res = await api.put(`/roles/${id}`, data);
  return res.data.data;
}

async function deleteRole(id: string): Promise<void> {
  await api.delete(`/roles/${id}`);
}

const ROLES_KEYS = {
  all: ['roles'] as const,
  list: (params?: QueryParams) => [...ROLES_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...ROLES_KEYS.all, 'detail', id] as const,
};

export function useRoles(params?: QueryParams) {
  return useQuery({
    queryKey: ROLES_KEYS.list(params),
    queryFn: () => fetchRoles(params),
    staleTime: 1000 * 60 * 5,
  });
}

export function useRole(id: string) {
  return useQuery({
    queryKey: ROLES_KEYS.detail(id),
    queryFn: () => fetchRole(id),
    enabled: !!id,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROLES_KEYS.all });
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRoleData }) => updateRole(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ROLES_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ROLES_KEYS.detail(variables.id) });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROLES_KEYS.all });
    },
  });
}

export function useRolePermissions() {
  const tenantId = useAuthStore(state => state.user?.tenantId);
  return useQuery({
    queryKey: ['roles', 'permissions', tenantId],
    queryFn: async (): Promise<string[]> => {
      const response = await api.get('/roles/permissions');
      const permissions: unknown = response.data.data;
      if (!Array.isArray(permissions) || !permissions.length || permissions.some(value => typeof value !== 'string')) {
        throw new Error('The permission list is unavailable. Please try again.');
      }
      return permissions;
    },
    enabled: !!tenantId,
    staleTime: 5 * 60 * 1000,
  });
}
