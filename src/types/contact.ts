import { CommunicationPreferences } from './communication';
export interface Contact {
  _id: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  designation?: string;
  customerId: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
  customFields?: Record<string, unknown>;
  communicationPreferences?: CommunicationPreferences;
}

export interface CreateContactData {
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  designation?: string;
  customerId: string;
  isPrimary?: boolean;
  customFields?: Record<string, unknown>;
  communicationPreferences?: CommunicationPreferences;
}

export type UpdateContactData = Partial<CreateContactData>;
