import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { TenantMembersResponse } from '@/types/membership';

export function useTenantMembers(tenantId: string) {
  return useQuery({
    queryKey: ['tenants', tenantId, 'members'],
    queryFn: async () => (await api.get(`/tenants/${tenantId}/members`)).data.data as TenantMembersResponse,
    enabled: !!tenantId,
  });
}

export function useMembershipAction(tenantId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['tenants', tenantId, 'members'] });
  return useMutation({
    mutationFn: async (input: { action: 'invite' | 'resend' | 'revoke-invitation' | 'suspend' | 'reactivate' | 'revoke-member' | 'assign-offices'; email?: string; id?: string; officeIds?: string[]; allOffices?: boolean }) => {
      if (input.action === 'invite') return (await api.post(`/tenants/${tenantId}/invitations`, { email: input.email })).data;
      if (input.action === 'resend') return (await api.post(`/tenants/${tenantId}/invitations/${input.id}/resend`)).data;
      if (input.action === 'revoke-invitation') return (await api.delete(`/tenants/${tenantId}/invitations/${input.id}`)).data;
      if (input.action === 'suspend' || input.action === 'reactivate') return (await api.post(`/tenants/${tenantId}/members/${input.id}/${input.action}`)).data;
      if (input.action === 'assign-offices') return (await api.patch(`/tenants/${tenantId}/members/${input.id}/offices`, { officeIds: input.officeIds || [], allOffices: input.allOffices === true })).data;
      return (await api.delete(`/tenants/${tenantId}/members/${input.id}`)).data;
    },
    onSuccess: refresh,
  });
}
