export interface Comment {
  _id: string;
  content: string;
  entityId: string;
  entityType: string;
  parentId?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  replies?: Comment[];
  repliesCount?: number;
}

export interface CreateCommentData {
  content: string;
  entityId: string;
  entityType: string;
  parentId?: string;
}

export interface UpdateCommentData {
  content: string;
}