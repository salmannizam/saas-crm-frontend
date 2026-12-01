import { CommunicationPreferences } from './communication';
export interface Customer {
  
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  industry?: string;
  website?: string;
  ownerId?: string;
  ownerName?: string;
  leadId?: string;
  createdAt: string;
  updatedAt: string;
  customFields?: Record<string, unknown>;
  communicationPreferences?: CommunicationPreferences;
}

export interface CreateCustomerData {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  industry?: string;
  website?: string;
  ownerId?: string;
  leadId?: string;
  customFields?: Record<string, unknown>;
  communicationPreferences?: CommunicationPreferences;
}

export type UpdateCustomerData = Partial<CreateCustomerData>;
