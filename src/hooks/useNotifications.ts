import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Notification } from '@/types/notification';
import { useAuthStore } from '@/stores/authStore';
import { usePublicSettings } from './useSettings';

export function useNotificationAccess() {
  const user = useAuthStore(state => state.user);
  const { data: settings } = usePublicSettings();
  const can = (action: string) => !!user && settings?.modules?.NOTIFICATIONS !== false && (user.permissions?.includes('*') || user.permissions?.includes(`notification.${action}`));
  return { view: can('view'), update: can('update'), remove: can('delete') };
}
export function useNotifications(page = 1, unreadOnly = false) {
  const user = useAuthStore(state => state.user); const access = useNotificationAccess();
  return useQuery({
    queryKey: ['notifications', user?.tenantId, user?.id, page, unreadOnly],
    queryFn: async ({ signal }) => {
      const response = await api.get('/notifications', { params: { page, limit: 20, ...(unreadOnly ? { isRead: false } : {}) }, signal });
      return { items: (response.data.data || []).map((item: Notification & { _id?: string }) => ({ ...item, id: item.id || item._id! })) as Notification[], meta: response.data.meta as { unreadCount: number; totalPages: number; total: number } };
    },
    enabled: !!user?.tenantId && access.view,
    refetchInterval: 60000, refetchIntervalInBackground: false, retry: false,
  });
}
function useNotificationMutation(action: (id: string) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: action, onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }) });
}
export function useMarkNotificationRead() { return useNotificationMutation(id => api.put(`/notifications/${id}/read`)); }
export function useDeleteNotification() { return useNotificationMutation(id => api.delete(`/notifications/${id}`)); }
export function useMarkAllNotificationsRead() { return useNotificationMutation(() => api.put('/notifications/read-all')); }
