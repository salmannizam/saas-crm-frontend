import { usePublicSettings } from './useSettings';
import { useAuthStore } from '@/stores/authStore';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { DashboardStats, DashboardOverview, DashboardPipeline, UpcomingTask, ActivityItem } from '@/types/dashboard';

async function fetchStats(): Promise<DashboardStats> {
  const res = await api.get('/dashboard/stats');
  return res.data.data;
}

async function fetchOverview(): Promise<DashboardOverview> {
  const res = await api.get('/dashboard/overview');
  return res.data.data;
}

async function fetchPipeline(): Promise<DashboardPipeline> {
  const res = await api.get('/dashboard/pipeline');
  return res.data.data;
}

async function fetchRecentActivity(limit = 10): Promise<ActivityItem[]> {
  const res = await api.get(`/dashboard/recent-activity?limit=${limit}`);
  return res.data.data;
}

async function fetchUpcomingTasks(days = 7): Promise<UpcomingTask[]> {
  const res = await api.get(`/dashboard/upcoming-tasks?days=${days}`);
  return res.data.data;
}

function useDashboardAccess(sources: [string, string][]) {
  const { data: settings } = usePublicSettings();
  const user = useAuthStore((state) => state.user);
  const enabled = !!user?.tenantId && settings?.modules.DASHBOARD === true && !!user?.permissions?.includes('dashboard.view') && sources.every(([module, permission]) => settings.modules[module] === true && user.permissions.includes(permission));
  return { tenantId: user?.tenantId, userId: user?.id, enabled, unavailable: !!settings && !enabled };
}

export function useDashboardStats() {
  const access = useDashboardAccess([["LEADS", "lead.view"], ["CUSTOMERS", "customer.view"], ["DEALS", "deal.view"], ["TASKS", "task.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['dashboard', access.tenantId, access.userId, 'stats'],
    queryFn: fetchStats,
    staleTime: 1000 * 60 * 2,
  });
  return { ...query, isUnavailable: access.unavailable, isLoading: query.isLoading || (query.isPending && !access.unavailable) };
}

export function useDashboardOverview() {
  const access = useDashboardAccess([["LEADS", "lead.view"], ["DEALS", "deal.view"], ["ACTIVITIES", "activity.view"], ["TASKS", "task.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['dashboard', access.tenantId, access.userId, 'overview'],
    queryFn: fetchOverview,
    staleTime: 1000 * 60 * 2,
  });
  return { ...query, isUnavailable: access.unavailable, isLoading: query.isLoading || (query.isPending && !access.unavailable) };
}

export function useDashboardPipeline() {
  const access = useDashboardAccess([["DEALS", "deal.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['dashboard', access.tenantId, access.userId, 'pipeline'],
    queryFn: fetchPipeline,
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable, isLoading: query.isLoading || (query.isPending && !access.unavailable) };
}

export function useRecentActivity(limit?: number) {
  const access = useDashboardAccess([["ACTIVITIES", "activity.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['dashboard', access.tenantId, access.userId, 'recent-activity', limit],
    queryFn: () => fetchRecentActivity(limit),
    staleTime: 1000 * 60 * 2,
  });
  return { ...query, isUnavailable: access.unavailable, isLoading: query.isLoading || (query.isPending && !access.unavailable) };
}

export function useUpcomingTasks(days?: number) {
  const access = useDashboardAccess([["TASKS", "task.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['dashboard', access.tenantId, access.userId, 'upcoming-tasks', days],
    queryFn: () => fetchUpcomingTasks(days),
    staleTime: 1000 * 60 * 2,
  });
  return { ...query, isUnavailable: access.unavailable, isLoading: query.isLoading || (query.isPending && !access.unavailable) };
}