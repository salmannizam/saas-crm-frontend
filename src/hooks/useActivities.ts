import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Activity } from '@/types/activity';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchActivities(params?: QueryParams): Promise<PaginatedResponse<Activity>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/activities?${searchParams.toString()}`);
  return {
    items: res.data.data.items,
    meta: res.data.data.meta,
  };
}

async function fetchEntityActivities(entityId: string): Promise<Activity[]> {
  const res = await api.get(`/activities/entity/${entityId}`);
  return res.data.data;
}

async function fetchActivity(id: string): Promise<Activity> {
  const res = await api.get(`/activities/${id}`);
  return res.data.data;
}

const ACTIVITIES_KEYS = {
  all: ['activities'] as const,
  list: (params?: QueryParams) => [...ACTIVITIES_KEYS.all, 'list', params] as const,
  entity: (entityId: string) => [...ACTIVITIES_KEYS.all, 'entity', entityId] as const,
  detail: (id: string) => [...ACTIVITIES_KEYS.all, 'detail', id] as const,
};

export function useActivities(params?: QueryParams) {
  return useQuery({
    queryKey: ACTIVITIES_KEYS.list(params),
    queryFn: () => fetchActivities(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useEntityActivities(entityId: string) {
  return useQuery({
    queryKey: ACTIVITIES_KEYS.entity(entityId),
    queryFn: () => fetchEntityActivities(entityId),
    enabled: !!entityId,
  });
}

export function useActivity(id: string) {
  return useQuery({
    queryKey: ACTIVITIES_KEYS.detail(id),
    queryFn: () => fetchActivity(id),
    enabled: !!id,
  });
}