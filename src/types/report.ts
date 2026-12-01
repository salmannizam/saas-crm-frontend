export type ReportRange = 'today' | 'week' | 'month' | 'quarter' | 'year';

export interface ReportSummary {
  currency?: string;
  dateRange: string;
  leads: {
    total: number;
    statusBreakdown: Record<string, number>;
  };
  customers: {
    total: number;
  };
  deals: {
    total: number;
    statusBreakdown: Record<string, { count: number; value: number }>;
  };
  tasks: {
    total: number;
    statusBreakdown: Record<string, number>;
  };
  revenue: number;
}

export interface LeadSourceReport {
  currency?: string;
  dateRange: string;
  sources: {
    name: string;
    count: number;
  }[];
}

export interface DealPipelineReport {
  currency?: string;
  dateRange: string;
  pipeline: {
    stage: string;
    count: number;
    totalValue: number;
    avgValue: number;
    deals: { title: string; value: number; probability: number }[];
  }[];
}

export interface ConversionReport {
  currency?: string;
  dateRange: string;
  leads: {
    total: number;
    converted: number;
    conversionRate: string;
  };
  deals: {
    total: number;
    won: number;
    winRate: string;
  };
}

export interface RevenueReport {
  currency?: string;
  dateRange: string;
  revenue: {
    period: string;
    total: number;
    deals: number;
  }[];
}

export interface UserPerformanceReport {
  currency?: string;
  dateRange: string;
  leadPerformance: {
    name: string;
    leads: number;
    converted: number;
  }[];
  dealPerformance: {
    name: string;
    deals: number;
    won: number;
    revenue: number;
  }[];
}