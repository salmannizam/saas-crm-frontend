import { QuotationItem } from './quotation';
export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export interface Invoice {
  items?: QuotationItem[];
  subtotal?: number;
  tax?: number;
  discount?: number;
  _id: string;
  invoiceNumber?: string;
  customerId: string;
  customerName?: string;
  quotationId?: string;
  quotationNumber?: string;
  amount: number;
  paidAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  dueDate?: string;
  currency?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvoiceData {
  invoiceNumber?: string;
  customerId: string;
  quotationId?: string;
  amount: number;
  paidAmount?: number;
  status?: InvoiceStatus;
  dueDate?: string;
  currency?: string;
  notes?: string;
}

export type UpdateInvoiceData = Partial<CreateInvoiceData>;

export interface RecordPaymentData {
  amount: number;
}