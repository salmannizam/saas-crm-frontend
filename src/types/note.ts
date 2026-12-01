export interface Note {
  id?: string;
  _id?: string;
  content: string;
  entityId: string;
  entityType: string;
  createdBy?: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteData {
  content: string;
  entityId: string;
  entityType: string;
}
