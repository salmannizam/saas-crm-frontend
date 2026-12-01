export interface CalendarEvent {
  _id: string;
  title: string;
  description?: string;
  start: Date;
  end?: Date;
  type: 'TASK' | 'FOLLOW_UP';
  status: string;
  priority?: string;
  entityType?: string;
  entityId?: string;
  assignedTo?: string;
  assignedToName?: string;
  color: string;
}

export type CalendarView = 'month' | 'week' | 'day';