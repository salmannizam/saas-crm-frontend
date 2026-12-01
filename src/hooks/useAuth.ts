import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { LoginCredentials, LoginResult, User } from '@/types/auth';
import { ApiResponse } from '@/types/common';
import { useEffect } from 'react';
import { useTenantStore } from '@/stores/tenantStore';
import { useRouter } from 'next/navigation';

const AUTH_KEYS = {
  me: ['auth', 'me'] as const,
};

async function loginApi(credentials: LoginCredentials): Promise<ApiResponse<LoginResult>> {
  const res = await api.post('/auth/login', credentials);
  return res.data;
}

async function logoutApi(): Promise<ApiResponse<null> & { emulationEnded?: boolean }> {
  if (typeof window !== 'undefined' && sessionStorage.getItem('platform-emulation-token')) {
    const res = await api.post('/auth/emulation/end');
    sessionStorage.removeItem('platform-emulation-token');
    sessionStorage.removeItem('platform-emulation-tenant');
    return { ...res.data, emulationEnded: true };
  }
  const res = await api.post('/auth/logout');
  return res.data;
}

async function fetchMe(): Promise<User> {
  const res = await api.get('/auth/me');
  return res.data.data;
}

export function useLogin() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: loginApi,
    onSuccess: (data) => {
      if (data.success && data.data && !data.data.requiresTenantSelection && !data.data.requiresCompany) {
        useTenantStore.getState().setActiveTenantId(data.data.tenantId || null);
        const user: User = {
          id: data.data.userId || '',
          _id: data.data.userId || '',
          accountId: data.data.accountId,
          tenantId: data.data.tenantId,
          membershipId: data.data.membershipId,
          product: 'crm',
          products: data.data.products,
          email: data.data.email || '',
          firstName: data.data.firstName || '',
          lastName: data.data.lastName,
          roleId: data.data.roleId || '',
          roleName: data.data.roleName || '',
          permissions: data.data.permissions || [],
          canViewHierarchy: false, // will be populated by /me
          isSuperAdmin: false,
        };
        setUser(user);
        queryClient.clear();
      }
    },
  });
}

export function useSelectTenant() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (input: { selectionToken: string; tenantId: string; invitationToken?: string }) => (await api.post('/auth/select-tenant', input)).data as ApiResponse<LoginResult>,
    onSuccess: (result) => {
      const data = result.data;
      if (!result.success || !data?.userId) return;
      useTenantStore.getState().setActiveTenantId(data.tenantId || null);
      setUser({
        id: data.userId, _id: data.userId, accountId: data.accountId, tenantId: data.tenantId,
        membershipId: data.membershipId, product: 'crm', products: data.products,
        email: data.email || '', firstName: data.firstName || '', lastName: data.lastName,
        roleId: data.roleId || '', roleName: data.roleName || '', permissions: data.permissions || [],
        canViewHierarchy: false, isSuperAdmin: false,
      });
      queryClient.clear();
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const logoutStore = useAuthStore((s) => s.logout);
  const router = useRouter();

  return useMutation({
    mutationFn: logoutApi,
    onSuccess: (result) => { if (result.emulationEnded) router.replace('/platform'); },
    onSettled: () => {
      logoutStore();
      useTenantStore.getState().setActiveTenantId(null);
      queryClient.clear();
    },
  });
}

export function useMe(options?: { enabled?: boolean }) {
  const setUser = useAuthStore((s) => s.setUser);

  const query = useQuery({
    queryKey: AUTH_KEYS.me,
    queryFn: fetchMe,
    enabled: options?.enabled ?? true,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (query.data) {
      setUser(query.data);
    }
    if (query.error) {
      useAuthStore.getState().logout();
    }
  }, [query.data, query.error, setUser]);

  return query;
}
