import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Customer, CreateCustomerData, UpdateCustomerData } from '@/types/customer';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchCustomers(params?: QueryParams): Promise<PaginatedResponse<Customer>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/customers?${searchParams.toString()}`);
  return {
    items: res.data.data.customers,
    meta: res.data.data.meta,
  };
}

async function fetchCustomer(id: string): Promise<Customer> {
  const res = await api.get(`/customers/${id}`);
  return res.data.data;
}

async function createCustomer(data: CreateCustomerData): Promise<Customer> {
  const res = await api.post('/customers', data);
  return res.data.data;
}

async function updateCustomer(id: string, data: UpdateCustomerData): Promise<Customer> {
  const res = await api.put(`/customers/${id}`, data);
  return res.data.data;
}

async function deleteCustomer(id: string): Promise<void> {
  await api.delete(`/customers/${id}`);
}

const CUSTOMERS_KEYS = {
  all: ['customers'] as const,
  list: (params?: QueryParams) => [...CUSTOMERS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...CUSTOMERS_KEYS.all, 'detail', id] as const,
};

export function useCustomers(params?: QueryParams) {
  return useQuery({
    queryKey: CUSTOMERS_KEYS.list(params),
    queryFn: () => fetchCustomers(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: CUSTOMERS_KEYS.detail(id),
    queryFn: () => fetchCustomer(id),
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CUSTOMERS_KEYS.all });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCustomerData }) => updateCustomer(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: CUSTOMERS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: CUSTOMERS_KEYS.detail(variables.id) });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CUSTOMERS_KEYS.all });
    },
  });
}