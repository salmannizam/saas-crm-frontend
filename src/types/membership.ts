export type MembershipStatus = 'invited' | 'active' | 'suspended' | 'revoked' | 'left';

export interface TenantMember {
  id: string;
  accountId: string;
  email: string;
  status: MembershipStatus;
  isOwner: boolean;
  officeIds: string[];
  allOffices: boolean;
  roleName: string;
  roleOfficeScope: 'all' | 'assigned';
  joinedAt?: string;
}

export interface TenantInvitation {
  id: string;
  email: string;
  status: 'pending' | 'expired';
  expiresAt: string;
  lastSentAt: string;
}

export interface TenantMembersResponse {
  members: TenantMember[];
  invitations: TenantInvitation[];
}
