'use client';
import { useActionFeedback } from '@/stores/actionFeedbackStore';
export default function ActionFeedback() {
  const { message, error, clear } = useActionFeedback();
  if (!message) return null;
  return <div role={error ? 'alert' : 'status'} className={`fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-4 rounded-xl border bg-card p-4 shadow-lg ${error ? 'text-danger border-danger/30' : 'text-success border-border'}`}>
    <p className="max-w-md text-sm">{message}</p><button type="button" onClick={clear} aria-label="Dismiss message" className="rounded px-2">×</button>
  </div>;
}
