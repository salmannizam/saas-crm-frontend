export type CustomEntity = 'leads' | 'customers' | 'contacts' | 'deals';
export type BusinessType = 'general' | 'sales' | 'real_estate' | 'clinic' | 'hospital' | 'call_center';
export type CustomFieldType = 'text' | 'number' | 'date' | 'dropdown' | 'multi_select' | 'checkbox';

export interface CustomField {
  key: string;
  label: string;
  type: CustomFieldType;
  options?: string[];
  visible: boolean;
  required: boolean;
  searchable: boolean;
  order: number;
  defaultValue?: unknown;
}

export interface EntityStatus {
  key: string;
  label: string;
  outcome: 'open' | 'won' | 'lost';
}

export interface WorkspaceCustomization {
  revision?: number;
  businessType: BusinessType;
  labels: Record<CustomEntity, string>;
  fields: Record<CustomEntity, CustomField[]>;
  leadStatuses: EntityStatus[];
  dealStages: EntityStatus[];
  hiddenModules: string[];
}

export const BUSINESS_TYPE_OPTIONS: { value: BusinessType; label: string }[] = [
  { value: 'general', label: 'General CRM' },
  { value: 'sales', label: 'Sales' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'clinic', label: 'Clinic Administration' },
  { value: 'hospital', label: 'Hospital Administration' },
  { value: 'call_center', label: 'Call Center CRM' },
];
