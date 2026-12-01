import type { BusinessType } from './customization';
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  ownerAccountId: string;
  status: 'active' | 'suspended' | 'archived' | 'deleted';
  region?: string;
  settings: { timezone: string; currency: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateTenantInput {
  name: string;
  slug: string;
  region?: string;
  businessType?: BusinessType;
}

export interface UpdateTenantInput {
  name?: string;
  slug?: string;
  region?: string;
  settings?: { timezone?: string; currency?: string };
}
