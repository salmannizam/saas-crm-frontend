import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Invoice, CreateInvoiceData, UpdateInvoiceData, RecordPaymentData } from '@/types/invoice';
import { PaginatedResponse, QueryParams } from '@/types/common';

function normalizeInvoice(value: Invoice): Invoice {
  const reference = (input: unknown): string => typeof input === 'string' ? input : input && typeof input === 'object' && '_id' in input ? String(input._id) : '';
  return { ...value, customerId: reference(value.customerId), quotationId: reference(value.quotationId) || undefined };
}

async function fetchInvoices(params?: QueryParams): Promise<PaginatedResponse<Invoice>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/invoices?${searchParams.toString()}`);
  return {
    items: (res.data.data.items || []).map(normalizeInvoice),
    meta: res.data.data.meta || {},
  };
}

async function fetchOverdueInvoices(): Promise<Invoice[]> {
  const res = await api.get('/invoices/overdue');
  return res.data.data.map(normalizeInvoice);
}

async function fetchInvoice(id: string): Promise<Invoice> {
  const res = await api.get(`/invoices/${id}`);
  return normalizeInvoice(res.data.data);
}

async function createInvoice(data: CreateInvoiceData): Promise<Invoice> {
  const res = await api.post('/invoices', data);
  return normalizeInvoice(res.data.data);
}

async function updateInvoice(id: string, data: UpdateInvoiceData): Promise<Invoice> {
  const res = await api.put(`/invoices/${id}`, data);
  return normalizeInvoice(res.data.data);
}

async function recordPayment(id: string, data: RecordPaymentData): Promise<Invoice> {
  const res = await api.put(`/invoices/${id}/payment`, data);
  return normalizeInvoice(res.data.data);
}

async function deleteInvoice(id: string): Promise<void> {
  await api.delete(`/invoices/${id}`);
}

const INVOICES_KEYS = {
  all: ['invoices'] as const,
  list: (params?: QueryParams) => [...INVOICES_KEYS.all, 'list', params] as const,
  overdue: () => [...INVOICES_KEYS.all, 'overdue'] as const,
  detail: (id: string) => [...INVOICES_KEYS.all, 'detail', id] as const,
};

export function useInvoices(params?: QueryParams) {
  return useQuery({
    queryKey: INVOICES_KEYS.list(params),
    queryFn: () => fetchInvoices(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useOverdueInvoices() {
  return useQuery({
    queryKey: INVOICES_KEYS.overdue(),
    queryFn: fetchOverdueInvoices,
    staleTime: 1000 * 60 * 5,
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: INVOICES_KEYS.detail(id),
    queryFn: () => fetchInvoice(id),
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEYS.all });
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInvoiceData }) => updateInvoice(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEYS.all });
      queryClient.invalidateQueries({ queryKey: INVOICES_KEYS.detail(variables.id) });
    },
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RecordPaymentData }) => recordPayment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEYS.all });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEYS.all });
    },
  });
}