export interface DashboardStats {
  currency?: string;
  totalLeads: number;
  totalCustomers: number;
  totalDeals: number;
  totalTasks: number;
}

export interface DashboardOverview {
  currency?: string;
  totalLeads: number;
  newLeads: number;
  wonDeals: number;
  lostDeals: number;
  totalRevenue: number;
  pendingTasks: number;
  recentActivities: ActivityItem[];
}

export interface ActivityItem {
  currency?: string;
  id: string;
  type: string;
  description: string;
  userId?: string;
  entityType?: string;
  entityId?: string;
  createdAt: string;
}

export interface PipelineStage {
  currency?: string;
  stage: string;
  count: number;
  totalValue: number;
  deals: {
    id: string;
    title: string;
    value: number;
    probability: number;
  }[];
}

export interface DashboardPipeline {
  currency?: string;
  stages: PipelineStage[];
}

export interface UpcomingTask {
  currency?: string;
  id: string;
  title: string;
  dueDate: string;
  status: string;
  priority: string;
}