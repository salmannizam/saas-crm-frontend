import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Lead, CreateLeadData, UpdateLeadData, LeadStatus } from '@/types/lead';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchLeads(params?: QueryParams): Promise<PaginatedResponse<Lead>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/leads?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchLead(id: string): Promise<Lead> {
  const res = await api.get(`/leads/${id}`);
  return res.data.data;
}

async function createLead(data: CreateLeadData): Promise<Lead> {
  const res = await api.post('/leads', data);
  return res.data.data;
}

async function updateLead(id: string, data: UpdateLeadData): Promise<Lead> {
  const res = await api.put(`/leads/${id}`, data);
  return res.data.data;
}

async function updateLeadStatus(id: string, status: LeadStatus): Promise<Lead> {
  const res = await api.put(`/leads/${id}/status`, { status });
  return res.data.data;
}

async function assignLead(id: string, userId: string): Promise<Lead> {
  const res = await api.put(`/leads/${id}/assign`, { userId });
  return res.data.data;
}

async function deleteLead(id: string): Promise<void> {
  await api.delete(`/leads/${id}`);
}

async function convertLead(id: string): Promise<void> {
  await api.put(`/leads/${id}/convert`);
}

const LEADS_KEYS = {
  all: ['leads'] as const,
  list: (params?: QueryParams) => [...LEADS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...LEADS_KEYS.all, 'detail', id] as const,
};

export function useLeads(params?: QueryParams) {
  return useQuery({
    queryKey: LEADS_KEYS.list(params),
    queryFn: () => fetchLeads(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useLead(id: string) {
  return useQuery({
    queryKey: LEADS_KEYS.detail(id),
    queryFn: () => fetchLead(id),
    enabled: !!id,
  });
}

export function useCreateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.all });
    },
  });
}

export function useUpdateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLeadData }) => updateLead(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.detail(variables.id) });
    },
  });
}

export function useUpdateLeadStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeadStatus }) => updateLeadStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.all });
    },
  });
}

export function useAssignLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) => assignLead(id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.all });
    },
  });
}

export function useDeleteLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.all });
    },
  });
}

export function useConvertLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: convertLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEYS.all });
    },
  });
}