import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { CatalogPlan, CatalogProduct } from '@/types/catalog';

export function useCatalogProducts() {
  return useQuery({ queryKey: ['catalog', 'products'], queryFn: async () => (await api.get('/catalog/products')).data.data as CatalogProduct[] });
}

export function useCatalogPlans(productCode?: string, tenantId?: string | null) {
  return useQuery({ queryKey: ['catalog', 'plans', tenantId, productCode || 'all'], enabled: !!tenantId, queryFn: async () => (await api.get(`/tenants/${tenantId}/billing/plans`, { params: productCode ? { productCode } : undefined })).data.data as CatalogPlan[] });
}
