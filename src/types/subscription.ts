import { CatalogPlan } from './catalog';

export type SubscriptionStatus = 'incomplete' | 'trial' | 'active' | 'past_due' | 'grace_period' | 'cancelled' | 'suspended' | 'expired';
export interface BillingContact { name: string; email: string; phone?: string; taxId?: string; address?: Record<string, string>; }
export interface TenantSubscription {
  id: string;
  productCode: string;
  planChangePending?: boolean;
  providerCode?: string;
  currentPlan: { planId: string; planCode: string; planName: string; planVersion: number; billingInterval: string; currency: string; priceMinorUnits: number; entitlements: CatalogPlan['entitlements'] };
  status: SubscriptionStatus;
  billingContact: BillingContact;
  trialEndsAt?: string | null;
  currentPeriodStartsAt?: string | null;
  currentPeriodEndsAt?: string | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt?: string | null;
  gracePeriodEndsAt?: string | null;
  scheduledPlan?: TenantSubscription['currentPlan'] | null;
  scheduledPlanEffectiveAt?: string | null;
}
export interface BillingInvoice { id: string; invoiceNumber: string; status: string; currency: string; subtotalMinorUnits: number; taxMinorUnits: number; totalMinorUnits: number; paidMinorUnits: number; dueAt: string; issuedAt: string; paidAt?: string | null; }
export interface PaymentAttempt { id: string; invoiceId?: string; kind: 'payment' | 'refund' | 'credit'; status: string; amountMinorUnits: number; currency: string; providerCode: string; failureCode?: string; failureMessage?: string; createdAt: string; }
export interface BillingOverview {
  subscription: TenantSubscription | null;
  subscriptions: TenantSubscription[];
  usage: { seats: number; offices: number; storageBytes: number; leadsPerMonth: number; apiCallsPerMonth: number };
  limits: Array<{ key: string; type: string; value: boolean | number }>;
  invoices: BillingInvoice[];
  paymentAttempts: PaymentAttempt[];
  paymentProviderConfigured: boolean;
}
