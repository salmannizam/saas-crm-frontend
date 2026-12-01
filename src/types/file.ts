export interface FileItem {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  url?: string;
  entityType?: string;
  entityId?: string;
  isPublic: boolean;
  uploadedBy?: string;
  uploadedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StorageUsed {
  totalSize: number;
  totalFiles: number;
  limit: number;
}
