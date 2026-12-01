export interface Activity {
  _id: string;
  userId: {
    _id: string;
    firstName: string;
    lastName?: string;
    email: string;
  };
  type: string;
  message?: string;
  description?: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type ActivityType =
  | 'LEAD_CREATED' | 'LEAD_UPDATED' | 'LEAD_STATUS_CHANGED' | 'LEAD_CONVERTED' | 'LEAD_DELETED'
  | 'CUSTOMER_CREATED' | 'CUSTOMER_UPDATED' | 'CUSTOMER_DELETED'
  | 'DEAL_CREATED' | 'DEAL_UPDATED' | 'DEAL_STAGE_CHANGED' | 'DEAL_WON' | 'DEAL_LOST' | 'DEAL_DELETED'
  | 'TASK_CREATED' | 'TASK_UPDATED' | 'TASK_STATUS_CHANGED' | 'TASK_COMPLETED' | 'TASK_DELETED'
  | 'CONTACT_CREATED' | 'CONTACT_UPDATED'
  | 'NOTE_CREATED' | 'COMMENT_CREATED'
  | 'FILE_UPLOADED' | 'FILE_DELETED'
  | 'USER_LOGIN' | 'USER_LOGOUT' | 'USER_CREATED' | 'USER_UPDATED' | 'USER_DELETED'
  | 'ROLE_CREATED' | 'ROLE_UPDATED'
  | 'SETTINGS_UPDATED' | 'INTEGRATION_CREATED' | 'INTEGRATION_DELETED' | 'INTEGRATION_STATUS_CHANGED'
  | 'FOLLOW_UP_CREATED' | 'FOLLOW_UP_UPDATED' | 'FOLLOW_UP_COMPLETED' | 'FOLLOW_UP_MISSED' | 'FOLLOW_UP_DELETED'
  | 'INVOICE_CREATED' | 'INVOICE_UPDATED' | 'INVOICE_PAID' | 'INVOICE_DELETED'
  | 'QUOTATION_CREATED' | 'QUOTATION_UPDATED' | 'QUOTATION_DELETED';
