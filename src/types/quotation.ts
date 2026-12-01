export type QuotationStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';

export interface QuotationItem {
  catalogItemId?: string;
  catalogUpdatedAt?: string;
  sku?: string;
  unit?: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Quotation {
  _id: string;
  quotationNumber?: string;
  customerId: string;
  customerName?: string;
  dealId?: string;
  dealTitle?: string;
  items: QuotationItem[];
  subtotal: number;
  tax?: number;
  discount?: number;
  totalAmount: number;
  currency?: string;
  status: QuotationStatus;
  notes?: string;
  validUntil?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateQuotationData {
  quotationNumber?: string;
  customerId: string;
  dealId?: string;
  items: QuotationItem[];
  tax?: number;
  discount?: number;
  currency?: string;
  notes?: string;
  validUntil?: string;
}

export type UpdateQuotationData = Partial<CreateQuotationData>;