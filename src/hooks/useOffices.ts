import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Office } from '@/types/office';

export function useOffices() {
  return useQuery({ queryKey: ['offices'], queryFn: async () => (await api.get('/offices')).data.data as Office[] });
}

export function useSaveOffice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Office> & { name: string; code: string }) => input.id
      ? (await api.patch(`/offices/${input.id}`, input)).data.data as Office
      : (await api.post('/offices', input)).data.data as Office,
    onSuccess: () => client.invalidateQueries({ queryKey: ['offices'] }),
  });
}
