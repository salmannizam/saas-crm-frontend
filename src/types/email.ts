export interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  type: 'TRANSACTIONAL' | 'PROMOTIONAL';
  subject: string;
  body: string;
  variables: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLog {
  id: string;
  to: string;
  subject: string;
  templateId?: string;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'SUPPRESSED';
  sentAt?: string;
  error?: string;
  createdAt: string;
}

export interface CreateEmailTemplateData {
  name: string;
  code: string;
  type: 'TRANSACTIONAL' | 'PROMOTIONAL';
  subject: string;
  body: string;
}

export interface SendEmailData {
  to: string;
  templateCode: string;
  variables?: Record<string, string>;
}
