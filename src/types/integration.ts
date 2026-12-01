export type AssignmentMode = 'FIXED_USER' | 'ROUND_ROBIN' | 'ROLE_BASED';

export interface Integration {
  _id: string;
  name: string;
  provider: string;
  isActive: boolean;
  credentials?: Record<string, string>;
  assignmentMode?: AssignmentMode;
  assignedUserId?: string;
  assignedRoleId?: string;
  settings?: Record<string, unknown>;
  stats?: {
    totalLeads: number;
    lastSyncAt?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateIntegrationData {
  name: string;
  provider: string;
  isActive?: boolean;
  credentials?: Record<string, string>;
  assignmentMode?: AssignmentMode;
  assignedUserId?: string;
  assignedRoleId?: string;
  settings?: Record<string, unknown>;
}

export type UpdateIntegrationData = Partial<CreateIntegrationData>;