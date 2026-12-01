import { useAuthStore } from '@/stores/authStore';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { PublicSettings } from '@/types/settings';

async function fetchPublicSettings(authenticated: boolean): Promise<PublicSettings> {
  const res = await api.get(authenticated ? '/settings/workspace' : '/settings/public');
  return res.data.data;
}

async function fetchSettings(): Promise<PublicSettings> {
  const res = await api.get('/settings');
  return res.data.data;
}

export function usePublicSettings() {
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const tenantId = useAuthStore((state) => state.user?.tenantId);
  return useQuery({
    queryKey: ['settings', 'public', authenticated, tenantId],
    queryFn: () => fetchPublicSettings(authenticated && !!tenantId),
    staleTime: 0,
    refetchInterval: authenticated && !!tenantId ? 60_000 : false,
  });
}

export function useSettings(enabled = true) {
  const tenantId = useAuthStore(state => state.user?.tenantId);
  return useQuery({
    queryKey: ['settings', 'private', tenantId],
    enabled: enabled && !!tenantId,
    queryFn: fetchSettings,
    staleTime: 1000 * 60 * 5,
  });
}