import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { CatalogItem, CatalogItemData } from '@/types/catalog-item';
import { PaginatedResponse } from '@/types/common';
export function useCatalogItems(params: { page?: number; search?: string; active?: boolean; limit?: number } = {}) {
  const user = useAuthStore(s => s.user);
  const allowed = useAuthStore(s => s.hasPermission('quotation.catalog.view'));
  return useQuery({ queryKey: ['catalog-items', user?.tenantId, user?.id, params], enabled: !!user?.tenantId && allowed,
    queryFn: async (): Promise<PaginatedResponse<CatalogItem>> => (await api.get('/quotations/catalog/items', { params })).data.data });
}
export function useSaveCatalogItem() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async ({ item, id, expectedUpdatedAt }: { item: CatalogItemData; id?: string; expectedUpdatedAt?: string }) => (id ? await api.put(`/quotations/catalog/items/${id}`, { ...item, expectedUpdatedAt }) : await api.post('/quotations/catalog/items', item)).data.data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['catalog-items'] }) });
}
