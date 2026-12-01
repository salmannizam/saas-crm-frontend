import type { Metadata } from 'next';
import './globals.css';
import Providers from './providers';
import AuthGuard from '@/components/AuthGuard';
import ThemeInit from '@/components/ThemeInit';
import ErrorBoundary from '@/components/error/ErrorBoundary';

export const metadata: Metadata = {
  title: 'CRM',
  description: 'White-label CRM',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=JSON.parse(localStorage.getItem('theme-storage')||'{}').state?.theme;var d=t==='dark'||((t!=='light'&&t!=='dark')&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}catch(e){var d=matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}})();` }} /></head>
      <body className="font-sans">
        <Providers>
          <ThemeInit />
          <AuthGuard>
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
          </AuthGuard>
        </Providers>
      </body>
    </html>
  );
}
