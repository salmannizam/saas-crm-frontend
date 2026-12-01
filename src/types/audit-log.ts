export interface AuditLog {
  _id: string;
  userId?: string;
  userName?: string;
  module: string;
  action: string;
  description: string;
  entityId?: string;
  entityType?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: { changedFields?: string[]; valuesRedacted?: boolean };
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export type AuditLogAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'IMPORT';