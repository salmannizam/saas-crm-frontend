export type ModuleCode = 
  | 'DASHBOARD'
  | 'USERS'
  | 'ROLES'
  | 'OFFICES'
  | 'LEADS'
  | 'CUSTOMERS'
  | 'CONTACTS'
  | 'DEALS'
  | 'TASKS'
  | 'FOLLOWUPS'
  | 'NOTES'
  | 'FILES'
  | 'QUOTATIONS'
  | 'INVOICES'
  | 'ACTIVITIES'
  | 'NOTIFICATIONS'
  | 'REPORTS'
  | 'COMMENTS'
  | 'INTEGRATIONS'
  | 'SAVED_FILTERS'
  | 'TAGS'
  | 'AUDIT_LOGS'
  | 'COMPANY'
  | 'SETTINGS'
  | 'EMAILS'
  | 'INDUSTRY';

export interface AppSettings {
  companyName: string;
  logo?: string;
  modules: Record<ModuleCode, boolean>;
  theme?: 'light' | 'dark' | 'system';
  currency?: string;
  timezone?: string;
  dateFormat?: string;
  createdAt?: string;
  updatedAt?: string;
}


export interface Settings {
  companyName: string;
  logo?: string;
  modules?: Record<string, boolean>;
  currency?: string;
  timezone?: string;
  dateFormat?: string;
  theme?: 'light' | 'dark' | 'system';
  [key: string]: unknown; // Allow additional fields
}

export interface PublicSettings {
  subscriptionAccess?: { required: boolean; allowed: boolean };
  companyName: string;
  logo?: string;
  modules: Record<string, boolean>;
  currency?: string;
  timezone?: string;
  dateFormat?: string;
  theme?: 'light' | 'dark' | 'system';
  customization?: import('./customization').WorkspaceCustomization;
  [key: string]: unknown;
}

export interface UpdateSettingsData {
  companyName?: string;
  logo?: string;
  currency?: string;
  timezone?: string;
  dateFormat?: string;
  theme?: 'light' | 'dark' | 'system';
}
