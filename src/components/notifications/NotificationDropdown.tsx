'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Bell, X } from 'lucide-react';
import { useNotifications, useNotificationAccess } from '@/hooks/useNotifications';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import NotificationList from './NotificationList';

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false); const access = useNotificationAccess();
  const { data } = useNotifications(); const count = data?.meta.unreadCount || 0;
  if (!access.view) return null;
  return <><Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${count ? `, ${count} unread` : ''}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}><Bell className="h-5 w-5" />{count > 0 && <span className="absolute right-0 top-0 rounded-full bg-primary px-1.5 text-[10px] leading-5 text-primary-foreground">{count > 99 ? '99+' : count}</span>}</Button><Dialog open={open} onClose={() => setOpen(false)} label="Notifications" className="sm:ml-auto sm:mr-6 sm:mt-20 sm:max-w-md"><div className="flex items-center justify-between border-b border-border px-4 py-3"><div><h2 className="font-semibold">Notifications</h2><p className="text-xs text-muted-foreground">Your latest workspace updates</p></div><Button variant="ghost" size="icon" aria-label="Close notifications" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button></div><NotificationList onNavigate={() => setOpen(false)} /><Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-border p-4 text-center text-sm font-medium text-brand">Open notification center</Link></Dialog></>;
}
