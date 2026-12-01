export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'MISSED';

export interface FollowUp {
  _id: string;
  title: string;
  notes?: string;
  followUpDate: string;
  status: FollowUpStatus;
  assignedTo?: string;
  assignedToName?: string;
  entityId?: string;
  entityType?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFollowUpData {
  title: string;
  notes?: string;
  followUpDate: string;
  status?: FollowUpStatus;
  assignedTo?: string;
  entityId?: string;
  entityType?: string;
}

export type UpdateFollowUpData = Partial<CreateFollowUpData>;