export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskType = 'CALL' | 'EMAIL' | 'MEETING' | 'FOLLOW_UP' | 'OTHER';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  type?: TaskType;
  assignedTo?: string;
  assignedToName?: string;
  dueDate?: string;
  leadId?: string;
  customerId?: string;
  dealId?: string;
  reminderAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  type?: TaskType;
  assignedTo?: string;
  dueDate?: string;
  leadId?: string;
  customerId?: string;
  dealId?: string;
  reminderAt?: string;
}

export type UpdateTaskData = Partial<CreateTaskData>;