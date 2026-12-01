'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Calendar from '@/components/calendar/Calendar';
import { useTasks } from '@/hooks/useTasks';
import { useFollowUps } from '@/hooks/useFollowUps';
import { CalendarEvent } from '@/types/calendar';
import Button from '@/components/ui/Button';
import { CalendarDays, Plus } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/stores/authStore';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';
import { workspaceWallDate } from '@/lib/workspace-format';

export default function CalendarPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const { timezone, formatDate } = useWorkspaceFormat();
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const { data: tasksData } = useTasks({ limit: 1000 });
  const { data: followUpsData } = useFollowUps({ limit: 1000 });

  const events: CalendarEvent[] = useMemo(() => {
    const taskEvents: CalendarEvent[] = (tasksData?.items || []).map((task) => ({
      _id: task._id,
      title: task.title,
      description: task.description,
      start: new Date(task.dueDate || task.createdAt),
      type: 'TASK',
      status: task.status,
      priority: task.priority,
      entityType: task.leadId ? 'LEAD' : task.customerId ? 'CUSTOMER' : task.dealId ? 'DEAL' : undefined,
      entityId: task.leadId || task.customerId || task.dealId,
      assignedTo: task.assignedTo,
      assignedToName: task.assignedToName,
      color: 'blue',
    }));

    const followUpEvents: CalendarEvent[] = (followUpsData?.items || []).map((followUp) => ({
      _id: followUp._id,
      title: followUp.title,
      description: followUp.notes,
      start: new Date(followUp.followUpDate),
      type: 'FOLLOW_UP',
      status: followUp.status,
      entityType: followUp.entityType,
      entityId: followUp.entityId,
      assignedTo: followUp.assignedTo,
      assignedToName: followUp.assignedToName,
      color: 'purple',
    }));

    return [...taskEvents, ...followUpEvents];
  }, [tasksData, followUpsData]);

  const handleEventClick = (event: CalendarEvent) => {
    if (event.type === 'TASK') {
      router.push(`/tasks/${event._id}`);
    } else {
      router.push(`/follow-ups/${event._id}`);
    }
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const canCreateTask = hasPermission('task.create');
  const canCreateFollowUp = hasPermission('followup.create');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Calendar</h2>
            <p className="text-muted-foreground">Tasks and follow-ups at a glance</p>
          </div>
          <div className="flex items-center gap-2">
            {canCreateTask && (
              <Link href="/tasks/new">
                <Button variant="outline" size="sm">
                  <Plus className="mr-1 h-4 w-4" />
                  Task
                </Button>
              </Link>
            )}
            {canCreateFollowUp && (
              <Link href="/follow-ups/new">
                <Button variant="outline" size="sm">
                  <Plus className="mr-1 h-4 w-4" />
                  Follow-up
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Calendar */}
        <Calendar
          events={events}
          timezone={timezone}
          onEventClick={handleEventClick}
          onDateClick={handleDateClick}
        />

        {/* Selected Date Events */}
        {selectedDate && (
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Events for {formatDate(`${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`)}
            </h3>
            <div className="space-y-3">
              {events
                .filter((e) => {
                  const eventDate = workspaceWallDate(e.start, timezone);
                  return eventDate.toDateString() === selectedDate.toDateString();
                })
                .map((event) => (
                  <div
                    key={event._id}
                    onClick={() => handleEventClick(event)}
                    className="flex items-center gap-4 rounded-md border border-border p-3 hover:bg-accent/50 cursor-pointer transition-colors"
                  >
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${event.type === 'TASK' ? 'bg-info/10' : 'bg-info/10'}`}>
                      <CalendarDays className={`h-5 w-5 ${event.type === 'TASK' ? 'text-info' : 'text-info'}`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{event.title}</p>
                      <p className="text-sm text-muted-foreground">{event.description || 'No description'}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground">
                          {formatDate(event.start, true).split(', ').slice(-1)[0]}
                        </span>
                        {event.assignedToName && (
                          <span className="text-xs text-muted-foreground">Assigned: {event.assignedToName}</span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full ${event.status === 'DONE' || event.status === 'COMPLETED' ? 'bg-success/10 text-success' : event.status === 'CANCELLED' || event.status === 'MISSED' ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'}`}>
                          {event.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              {events.filter((e) => {
                  const eventDate = workspaceWallDate(e.start, timezone);
                return eventDate.toDateString() === selectedDate.toDateString();
              }).length === 0 && (
                <p className="text-sm text-muted-foreground">No events for this date</p>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
