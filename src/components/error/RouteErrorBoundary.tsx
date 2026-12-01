'use client';

import { useEffect } from 'react';
import Button from '@/components/ui/Button';
import { AlertTriangle, Home, ArrowLeft } from 'lucide-react';
import Link from 'next/link';


interface RouteErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RouteErrorBoundary({ error, reset }: RouteErrorBoundaryProps) {


  useEffect(() => {
    console.error('Route error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-danger/10 mb-6">
        <AlertTriangle className="h-10 w-10 text-danger" />
      </div>
      <h1 className="text-3xl font-bold text-foreground mb-2">Oops!</h1>
      <p className="text-muted-foreground max-w-md mb-2">
        {error.message || 'An unexpected error occurred while loading this page.'}
      </p>
      {error.digest && (
        <p className="text-xs text-muted-foreground font-mono mb-6">Error ID: {error.digest}</p>
      )}
      <div className="flex gap-3">
        <Button onClick={reset}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Try Again
        </Button>
        <Link href="/dashboard">
          <Button variant="outline">
            <Home className="mr-2 h-4 w-4" />
            Go Home
          </Button>
        </Link>
      </div>
    </div>
  );
}