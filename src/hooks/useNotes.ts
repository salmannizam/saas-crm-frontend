import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Note, CreateNoteData } from '@/types/note';

async function fetchEntityNotes(entityType: string, entityId: string): Promise<Note[]> {
  const res = await api.get(`/notes/entity/${entityType}/${entityId}`);
  return res.data.data;
}

async function createNote(data: CreateNoteData): Promise<Note> {
  const res = await api.post('/notes', data);
  return res.data.data;
}

async function deleteNote(id: string): Promise<void> {
  await api.delete(`/notes/${id}`);
}

const NOTES_KEYS = {
  all: ['notes'] as const,
  entity: (entityType: string, entityId: string) => [...NOTES_KEYS.all, 'entity', entityType, entityId] as const,
};

export function useEntityNotes(entityType: string, entityId: string) {
  return useQuery({
    queryKey: NOTES_KEYS.entity(entityType, entityId),
    queryFn: () => fetchEntityNotes(entityType, entityId),
    enabled: !!entityId,
  });
}

export function useCreateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createNote,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: NOTES_KEYS.entity(variables.entityType, variables.entityId),
      });
    },
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteNote,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTES_KEYS.all });
    },
  });
}