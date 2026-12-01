import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { BillingContact, BillingOverview } from '@/types/subscription';

export function useBillingOverview(tenantId: string, productCode?: string) {
  return useQuery({ queryKey: ['billing', tenantId, productCode || 'all'], enabled: !!tenantId, queryFn: async () => (await api.get(`/tenants/${tenantId}/billing/overview`, { params: productCode ? { productCode } : undefined })).data.data as BillingOverview });
}

export function useBillingActions(tenantId: string) {
  const client = useQueryClient();
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['billing', tenantId] }),
      client.invalidateQueries({ queryKey: ['settings', 'public'] }),
    ]);
  };
  return {
    start: useMutation({ mutationFn: async (input: { planId: string; billingContact: BillingContact }) => (await api.post(`/tenants/${tenantId}/billing/subscriptions`, input)).data.data, onSuccess: refresh }),
    changePlan: useMutation({ mutationFn: async (input: { id: string; planId: string }) => (await api.post(`/tenants/${tenantId}/billing/subscriptions/${input.id}/plan`, { planId: input.planId, effective: 'period_end' })).data.data, onSuccess: refresh }),
    cancel: useMutation({ mutationFn: async (id: string) => (await api.post(`/tenants/${tenantId}/billing/subscriptions/${id}/cancel`, { atPeriodEnd: true })).data.data, onSuccess: refresh }),
    reactivate: useMutation({ mutationFn: async (id: string) => (await api.post(`/tenants/${tenantId}/billing/subscriptions/${id}/reactivate`)).data.data, onSuccess: refresh }),
    retry: useMutation({ mutationFn: async (id: string) => (await api.post(`/tenants/${tenantId}/billing/subscriptions/${id}/retry-payment`)).data.data, onSuccess: refresh }),
    updateContact: useMutation({ mutationFn: async (input: { id: string; contact: BillingContact }) => (await api.post(`/tenants/${tenantId}/billing/subscriptions/${input.id}/contact`, input.contact)).data.data, onSuccess: refresh }),
  };
}
