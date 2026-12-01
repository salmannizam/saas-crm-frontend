import { useAuthStore } from '@/stores/authStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { EmailTemplate, EmailLog, CreateEmailTemplateData, SendEmailData } from '@/types/email';
import { PaginatedResponse, QueryParams } from '@/types/common';

function normalizeTemplate(value: EmailTemplate & { _id?: string }): EmailTemplate {
  return { ...value, id: value._id || value.id, variables: [...new Set(Array.from(`${value.subject} ${value.body}`.matchAll(/{{\s*([\w.]+)\s*}}/g), match => match[1]))] };
}

async function fetchEmailTemplates(): Promise<EmailTemplate[]> {
  const res = await api.get('/emails/templates');
  return res.data.data.map(normalizeTemplate);
}

async function fetchEmailLogs(params?: QueryParams): Promise<PaginatedResponse<EmailLog>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/emails/logs?${searchParams.toString()}`);
  return {
    items: res.data.data.map((value: EmailLog & { _id?: string; templateCode?: string; updatedAt?: string }) => ({ ...value, id: value._id || value.id, subject: value.subject || value.templateCode || 'Pending template', sentAt: value.status === 'SENT' ? value.updatedAt : undefined })),
    meta: res.data.meta,
  };
}

async function createEmailTemplate(data: CreateEmailTemplateData): Promise<EmailTemplate> {
  const res = await api.post('/emails/templates', data);
  return normalizeTemplate(res.data.data);
}

async function sendEmail(data: SendEmailData): Promise<void> {
  await api.post('/emails/send', data);
}

async function deleteEmailTemplate(id: string): Promise<void> {
  await api.delete(`/emails/templates/${id}`);
}

const EMAILS_KEYS = {
  all: ['emails'] as const,
  templates: () => [...EMAILS_KEYS.all, 'templates'] as const,
  logs: (params?: QueryParams) => [...EMAILS_KEYS.all, 'logs', params] as const,
};

export function useEmailTemplates() {
  const user = useAuthStore(s => s.user);
  const allowed = useAuthStore(s => s.hasPermission('email.template.view'));
  return useQuery({
    queryKey: [...EMAILS_KEYS.templates(), user?.tenantId, user?.id],
    enabled: allowed && !!user?.tenantId,
    queryFn: fetchEmailTemplates,
    staleTime: 1000 * 60 * 5,
  });
}

export function useEmailLogs(params?: QueryParams) {
  const user = useAuthStore(s => s.user);
  const allowed = useAuthStore(s => s.hasPermission('email.template.log.view'));
  return useQuery({
    queryKey: [...EMAILS_KEYS.logs(params), user?.tenantId, user?.id],
    enabled: allowed && !!user?.tenantId,
    queryFn: () => fetchEmailLogs(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useCreateEmailTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEmailTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMAILS_KEYS.templates() });
    },
  });
}

export function useSendEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendEmail,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: EMAILS_KEYS.all }); },
  });
}

export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteEmailTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMAILS_KEYS.templates() });
    },
  });
}