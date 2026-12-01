'use client';

import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay, isToday, eachDayOfInterval, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import Button from '@/components/ui/Button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalendarEvent, CalendarView } from '@/types/calendar';
import { workspaceWallDate } from '@/lib/workspace-format';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

interface CalendarProps {
  events: CalendarEvent[];
  timezone: string;
  onEventClick?: (event: CalendarEvent) => void;
  onDateClick?: (date: Date) => void;
  initialView?: CalendarView;
}

const STATUS_COLORS: Record<string, string> = {
  OPEN: 'bg-blue-500',
  IN_PROGRESS: 'bg-yellow-500',
  DONE: 'bg-green-500',
  CANCELLED: 'bg-red-500',
  PENDING: 'bg-blue-500',
  COMPLETED: 'bg-green-500',
  MISSED: 'bg-red-500',
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'border-l-2 border-l-green-500',
  MEDIUM: 'border-l-2 border-l-yellow-500',
  HIGH: 'border-l-2 border-l-red-500',
};

export default function Calendar({ events, timezone, onEventClick, onDateClick, initialView = 'month' }: CalendarProps) {
  const { formatDate } = useWorkspaceFormat();
  const [currentDate, setCurrentDate] = useState(() => workspaceWallDate(new Date(), timezone));
  const [view, setView] = useState<CalendarView>(initialView);

  const navigatePrevious = () => {
    if (view === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(addDays(currentDate, -7));
    else setCurrentDate(addDays(currentDate, -1));
  };

  const navigateNext = () => {
    if (view === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(addDays(currentDate, 7));
    else setCurrentDate(addDays(currentDate, 1));
  };

  const navigateToday = () => setCurrentDate(workspaceWallDate(new Date(), timezone));

  const calendarDays = useMemo(() => {
    if (view === 'month') {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart);
      const calendarEnd = endOfWeek(monthEnd);
      return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    } else if (view === 'week') {
      const weekStart = startOfWeek(currentDate);
      const weekEnd = endOfWeek(currentDate);
      return eachDayOfInterval({ start: weekStart, end: weekEnd });
    } else {
      return [startOfDay(currentDate)];
    }
  }, [currentDate, view]);

  const getEventsForDay = (day: Date) => {
    return events.filter((event) => {
      const eventStart = workspaceWallDate(event.start, timezone);
      const eventEnd = event.end ? workspaceWallDate(event.end, timezone) : eventStart;
      return isWithinInterval(day, { start: startOfDay(eventStart), end: endOfDay(eventEnd) }) || isSameDay(day, eventStart);
    });
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold text-foreground">
            {view === 'month' && new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(currentDate)}
            {view === 'week' && `${formatDate(startOfWeek(currentDate))} - ${formatDate(endOfWeek(currentDate))}`}
            {view === 'day' && formatDate(`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`)}
          </h2>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Previous period" onClick={navigatePrevious}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={navigateToday}>
              Today
            </Button>
            <Button variant="outline" size="icon" aria-label="Next period" onClick={navigateNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(['month', 'week', 'day'] as CalendarView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                view === v
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              }`}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-lg border border-border bg-card shadow-sm overflow-x-auto">
        {/* Week day headers */}
        <div className="grid min-w-[640px] grid-cols-7 border-b border-border bg-muted/50">
          {weekDays.map((day) => (
            <div key={day} className="px-3 py-2 text-center text-sm font-medium text-muted-foreground">
              {day}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className={`grid ${view === 'day' ? 'grid-cols-1' : 'min-w-[640px] grid-cols-7'} auto-rows-fr`}>
          {calendarDays.map((day) => {
            const dayEvents = getEventsForDay(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isTodayDate = isToday(day);

            return (
              <div
                key={day.toISOString()}
                onClick={() => onDateClick?.(day)}
                className={`min-h-[120px] border-b border-r border-border p-2 transition-colors hover:bg-accent/30 cursor-pointer ${
                  !isCurrentMonth && view === 'month' ? 'bg-muted/30' : ''
                } ${isTodayDate ? 'bg-primary/5' : ''}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-sm font-medium ${
                      isTodayDate
                        ? 'flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground'
                        : isCurrentMonth || view !== 'month'
                        ? 'text-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="text-xs text-muted-foreground">{dayEvents.length}</span>
                  )}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((event) => (
                    <div
                      key={event._id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventClick?.(event);
                      }}
                      className={`rounded px-2 py-1 text-xs cursor-pointer hover:opacity-80 transition-opacity ${PRIORITY_COLORS[event.priority || ''] || ''} ${event.type === 'FOLLOW_UP' ? 'bg-info/10 text-info dark:text-purple-300' : 'bg-info/10 text-info dark:text-blue-300'}`}
                    >
                      <div className="flex items-center gap-1 truncate">
                        <div className={`h-1.5 w-1.5 rounded-full shrink-0 ${STATUS_COLORS[event.status] || 'bg-gray-500'}`} />
                        <span className="truncate">{event.title}</span>
                      </div>
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <p className="text-xs text-muted-foreground pl-2">+{dayEvents.length - 3} more</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
          <span>Task</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-purple-500" />
          <span>Follow-up</span>
        </div>
      </div>
    </div>
  );
}
