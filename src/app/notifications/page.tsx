'use client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import NotificationList from '@/components/notifications/NotificationList';
export default function NotificationsPage() {
  return <DashboardLayout><div className="mx-auto max-w-3xl space-y-6"><header><p className="mb-1 text-xs font-semibold uppercase tracking-widest text-brand">Workspace inbox</p><h1 className="text-2xl font-semibold">Notifications</h1><p className="mt-2 text-sm text-muted-foreground">Stay up to date with assignments and company updates.</p></header><section className="overflow-hidden rounded-2xl border border-border bg-card"><NotificationList /></section></div></DashboardLayout>;
}
