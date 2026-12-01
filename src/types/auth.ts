export interface User {
  id?: string;
  _id: string;
  accountId?: string;
  tenantId?: string;
  membershipId?: string;
  product?: string;
  products?: string[];
  email: string;
  firstName: string;
  lastName?: string;
  roleId: string;
  roleName: string;
  permissions: string[];
  canViewHierarchy: boolean;
  isSuperAdmin: boolean;
  phone?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  tenantId?: string;
}

export interface LoginResult {
  userId?: string;
  accountId?: string;
  tenantId?: string;
  membershipId?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roleId?: string;
  roleName?: string;
  permissions?: string[];
  products?: string[];
  requiresTenantSelection?: boolean;
  requiresCompany?: boolean;
  invitationOnly?: boolean;
  onboardingToken?: string;
  selectionToken?: string;
  tenants?: { tenantId: string; name: string; slug: string }[];
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    userId: string;
    accountId: string;
    email: string;
    firstName: string;
    lastName?: string;
    roleId: string;
    roleName: string;
    permissions: string[];
    products: string[];
  };
}

export interface JwtPayload {
  userId: string;
  email: string;
  roleId: string;
  roleName: string;
  permissions: string[];
  canViewHierarchy: boolean;
  isSuperAdmin: boolean;
}
