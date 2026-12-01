import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Task, CreateTaskData, UpdateTaskData, TaskStatus } from '@/types/task';
import { PaginatedResponse, QueryParams } from '@/types/common';

async function fetchTasks(params?: QueryParams): Promise<PaginatedResponse<Task>> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const res = await api.get(`/tasks?${searchParams.toString()}`);
  return {
    items: res.data.data?.items || [],
    meta: res.data.data?.meta || {},
  };
}

async function fetchTask(id: string): Promise<Task> {
  const res = await api.get(`/tasks/${id}`);
  return res.data.data;
}

async function createTask(data: CreateTaskData): Promise<Task> {
  const res = await api.post('/tasks', data);
  return res.data.data;
}

async function updateTask(id: string, data: UpdateTaskData): Promise<Task> {
  const res = await api.put(`/tasks/${id}`, data);
  return res.data.data;
}

async function updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
  const res = await api.put(`/tasks/${id}/status`, { status });
  return res.data.data;
}

async function deleteTask(id: string): Promise<void> {
  await api.delete(`/tasks/${id}`);
}

const TASKS_KEYS = {
  all: ['tasks'] as const,
  list: (params?: QueryParams) => [...TASKS_KEYS.all, 'list', params] as const,
  detail: (id: string) => [...TASKS_KEYS.all, 'detail', id] as const,
};

export function useTasks(params?: QueryParams) {
  return useQuery({
    queryKey: TASKS_KEYS.list(params),
    queryFn: () => fetchTasks(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useTask(id: string) {
  return useQuery({
    queryKey: TASKS_KEYS.detail(id),
    queryFn: () => fetchTask(id),
    enabled: !!id,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEYS.all });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTaskData }) => updateTask(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TASKS_KEYS.detail(variables.id) });
    },
  });
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => updateTaskStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEYS.all });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEYS.all });
    },
  });
}