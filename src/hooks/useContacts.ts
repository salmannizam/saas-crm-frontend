import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Contact, CreateContactData, UpdateContactData } from '@/types/contact';
import { PaginatedResponse, QueryParams } from '@/types/common';

function normalizeContact(value: Omit<Contact, 'customerId'> & { customerId: string | { _id?: string; id?: string } }): Contact {
  return { ...value, customerId: typeof value.customerId === 'string' ? value.customerId : value.customerId?._id || value.customerId?.id || '' };
}

async function fetchContacts(params?: QueryParams): Promise<PaginatedResponse<Contact>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/contacts?${searchParams.toString()}`);
  return {
    items: res.data.data.items.map(normalizeContact),
    meta: res.data.data.meta,
  };
}

async function fetchContact(id: string): Promise<Contact> {
  const res = await api.get(`/contacts/${id}`);
  return normalizeContact(res.data.data);
}

async function fetchCustomerContacts(customerId: string): Promise<Contact[]> {
  const res = await api.get(`/contacts/customer/${customerId}`);
  return res.data.data.map(normalizeContact);
}

async function createContact(data: CreateContactData): Promise<Contact> {
  const res = await api.post('/contacts', data);
  return normalizeContact(res.data.data);
}

async function updateContact(id: string, data: UpdateContactData): Promise<Contact> {
  const res = await api.put(`/contacts/${id}`, data);
  return normalizeContact(res.data.data);
}

async function deleteContact(id: string): Promise<void> {
  await api.delete(`/contacts/${id}`);
}

const CONTACTS_KEYS = {
  all: ['contacts'] as const,
  list: (params?: QueryParams) => [...CONTACTS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...CONTACTS_KEYS.all, 'detail', id] as const,
  customer: (customerId: string) => [...CONTACTS_KEYS.all, 'customer', customerId] as const,
};

export function useContacts(params?: QueryParams) {
  return useQuery({
    queryKey: CONTACTS_KEYS.list(params),
    queryFn: () => fetchContacts(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useContact(id: string) {
  return useQuery({
    queryKey: CONTACTS_KEYS.detail(id),
    queryFn: () => fetchContact(id),
    enabled: !!id,
  });
}

export function useCustomerContacts(customerId: string) {
  return useQuery({
    queryKey: CONTACTS_KEYS.customer(customerId),
    queryFn: () => fetchCustomerContacts(customerId),
    enabled: !!customerId,
  });
}

export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createContact,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: CONTACTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: CONTACTS_KEYS.customer(variables.customerId) });
    },
  });
}

export function useUpdateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateContactData }) => updateContact(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONTACTS_KEYS.all });
    },
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONTACTS_KEYS.all });
    },
  });
}