export interface UserListItem {
  _id: string;
  accountId?: string;
  accountStatus?: 'active' | 'suspended';
  membershipStatus?: 'invited' | 'active' | 'suspended' | 'revoked' | 'left' | null;
  firstName: string;
  lastName?: string;
  email: string;
  roleId: string;
  roleName: string;
  phone?: string;
  isActive: boolean;
  isSuperAdmin?: boolean;
  reportingToUserId?: string;
  reportingToUser?: {
    _id: string;
    firstName: string;
    lastName?: string;
    email: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateUserData {
  firstName: string;
  lastName?: string;
  email: string;
  roleId: string;
  reportingToUserId?: string;
  phone?: string;
}

export type UpdateUserData = Partial<Omit<CreateUserData, 'email'>> & {
  isActive?: boolean;
};
