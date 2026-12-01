import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { CreateTenantInput, Tenant, UpdateTenantInput } from '@/types/tenant';

const TENANTS_KEY = ['tenants'] as const;

async function fetchTenants(): Promise<Tenant[]> {
  const response = await api.get('/tenants');
  return response.data.data;
}

async function fetchTenant(id: string): Promise<Tenant> {
  const response = await api.get(`/tenants/${id}`);
  return response.data.data;
}

export function useTenants() {
  return useQuery({ queryKey: TENANTS_KEY, queryFn: fetchTenants });
}

export function useTenant(id: string) {
  return useQuery({ queryKey: [...TENANTS_KEY, id], queryFn: () => fetchTenant(id), enabled: !!id });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTenantInput) => (await api.post('/tenants', input)).data.data as Tenant,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TENANTS_KEY }),
  });
}

export function useUpdateTenant(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateTenantInput) => (await api.patch(`/tenants/${id}`, input)).data.data as Tenant,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TENANTS_KEY }),
  });
}

export function useTenantAction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: 'suspend' | 'reactivate' | 'archive' | 'delete') => {
      const response = action === 'delete'
        ? await api.delete(`/tenants/${id}`)
        : await api.post(`/tenants/${id}/${action}`);
      return response.data.data as Tenant;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TENANTS_KEY }),
  });
}
