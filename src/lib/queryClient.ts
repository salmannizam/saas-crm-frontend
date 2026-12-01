import { useActionFeedback } from '@/stores/actionFeedbackStore';
import { QueryClient, MutationCache } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onMutate: () => useActionFeedback.getState().clear(),
    onError: error => useActionFeedback.getState().show(error.message || 'The action failed. Please try again.', true),
    onSuccess: () => useActionFeedback.getState().show('Action completed.'),
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});