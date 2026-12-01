export type LeadStatus = string;

export interface Lead {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  assignedTo?: string;
  assignedToName?: string;
  source?: string;
  notes?: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
  customFields?: Record<string, unknown>;
}

export interface CreateLeadData {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  assignedTo?: string;
  source?: string;
  notes?: string;
  customFields?: Record<string, unknown>;
}

export type UpdateLeadData = Partial<CreateLeadData> & {
  status?: LeadStatus;
};
