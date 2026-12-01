import { usePublicSettings } from './useSettings';
import { useAuthStore } from '@/stores/authStore';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { ReportSummary, LeadSourceReport, DealPipelineReport, ConversionReport, RevenueReport, UserPerformanceReport, ReportRange } from '@/types/report';

async function fetchSummary(range: ReportRange): Promise<ReportSummary> {
  const res = await api.get(`/reports/summary?range=${range}`);
  return res.data.data;
}

async function fetchLeadSources(range: ReportRange): Promise<LeadSourceReport> {
  const res = await api.get(`/reports/lead-sources?range=${range}`);
  return res.data.data;
}

async function fetchDealPipeline(range: ReportRange): Promise<DealPipelineReport> {
  const res = await api.get(`/reports/deal-pipeline?range=${range}`);
  return res.data.data;
}

async function fetchConversion(range: ReportRange): Promise<ConversionReport> {
  const res = await api.get(`/reports/conversion?range=${range}`);
  return res.data.data;
}

async function fetchRevenue(range: ReportRange): Promise<RevenueReport> {
  const res = await api.get(`/reports/revenue?range=${range}`);
  return res.data.data;
}

async function fetchUserPerformance(range: ReportRange): Promise<UserPerformanceReport> {
  const res = await api.get(`/reports/user-performance?range=${range}`);
  return res.data.data;
}

function useReportAccess(sources: [string, string][], team = false) {
  const { data: settings } = usePublicSettings();
  const user = useAuthStore(state => state.user);
  const enabled = !!user?.tenantId && settings?.modules.REPORTS === true && !!user.permissions?.includes('report.view') && (!team || user.canViewHierarchy || user.permissions.includes('record.access_all')) && sources.every(([module, permission]) => settings.modules[module] === true && user.permissions.includes(permission));
  return { tenantId: user?.tenantId, userId: user?.id, enabled, unavailable: !!settings && !enabled };
}

export function useReportSummary(range: ReportRange) {
  const access = useReportAccess([["LEADS", "lead.view"], ["CUSTOMERS", "customer.view"], ["DEALS", "deal.view"], ["TASKS", "task.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['reports', access.tenantId, access.userId, 'summary', range],
    queryFn: () => fetchSummary(range),
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable };
}

export function useLeadSources(range: ReportRange) {
  const access = useReportAccess([["LEADS", "lead.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['reports', access.tenantId, access.userId, 'lead-sources', range],
    queryFn: () => fetchLeadSources(range),
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable };
}

export function useDealPipeline(range: ReportRange) {
  const access = useReportAccess([["DEALS", "deal.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['reports', access.tenantId, access.userId, 'deal-pipeline', range],
    queryFn: () => fetchDealPipeline(range),
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable };
}

export function useConversion(range: ReportRange) {
  const access = useReportAccess([["LEADS", "lead.view"], ["DEALS", "deal.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['reports', access.tenantId, access.userId, 'conversion', range],
    queryFn: () => fetchConversion(range),
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable };
}

export function useRevenue(range: ReportRange) {
  const access = useReportAccess([["DEALS", "deal.view"]]);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['reports', access.tenantId, access.userId, 'revenue', range],
    queryFn: () => fetchRevenue(range),
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable };
}

export function useUserPerformance(range: ReportRange) {
  const access = useReportAccess([["LEADS", "lead.view"], ["DEALS", "deal.view"]], true);
  const query = useQuery({
    enabled: access.enabled,
    queryKey: ['reports', access.tenantId, access.userId, 'user-performance', range],
    queryFn: () => fetchUserPerformance(range),
    staleTime: 1000 * 60 * 5,
  });
  return { ...query, isUnavailable: access.unavailable };
}