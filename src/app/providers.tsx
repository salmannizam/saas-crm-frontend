'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { queryClient } from '@/lib/queryClient';
import ActionFeedback from '@/components/ActionFeedback';
import { ReactNode } from 'react';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ActionFeedback />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}