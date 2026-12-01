export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string;
  level: number;
  sortOrder?: number;
  color?: string;
  reportsToRoleId?: Role | string | null;
  permissions: string[];
  canViewHierarchy: boolean;
  officeScope: 'all' | 'assigned';
  isSystemRole: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoleData {
  name: string;
  code: string;
  description?: string;
  level: number;
  reportsToRoleId?: string;
  permissions: string[];
  canViewHierarchy?: boolean;
  officeScope?: 'all' | 'assigned';
  isSystemRole?: boolean;
}

export type UpdateRoleData = Partial<CreateRoleData>;
