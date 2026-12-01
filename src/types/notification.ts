export interface Notification {
  id: string;
  redirectUrl?: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  isRead: boolean;
  entityType?: string;
  entityId?: string;
  createdAt: string;
}