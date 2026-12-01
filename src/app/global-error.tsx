'use client';

import RouteErrorBoundary from '@/components/error/RouteErrorBoundary';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <RouteErrorBoundary error={error} reset={reset} />
      </body>
    </html>
  );
}