import type { BusinessType } from './customization';

export interface CatalogProduct {
  code: string;
  name: string;
  description: string;
  status: 'available' | 'coming_soon' | 'disabled';
  sortOrder: number;
}

export interface PlanEntitlement {
  key: string;
  type: 'feature' | 'limit' | 'usage';
  value: boolean | number;
}

export interface CatalogPlan {
  eligibleBusinessTypes?: BusinessType[];
  _id: string;
  productCode: string;
  code: string;
  name: string;
  version: number;
  billingInterval: 'monthly' | 'yearly' | 'one_time';
  currency: string;
  priceMinorUnits: number;
  trialPolicy: { enabled: boolean; days: number };
  entitlements: PlanEntitlement[];
  status: 'draft' | 'published' | 'retired';
}
