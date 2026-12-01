'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  useReportSummary,
  useLeadSources,
  useDealPipeline,
  useConversion,
  useRevenue,
  useUserPerformance,
} from '@/hooks/useReports';
import { useAuthStore } from '@/stores/authStore';
import { ReportRange } from '@/types/report';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import {
  Users,
  Handshake,
  DollarSign,
  Target,
  Calendar,
} from 'lucide-react';

const RANGES: { value: ReportRange; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
];

const COLORS = Array.from({ length: 8 }, (_, i) => `var(--color-chart-${i + 1})`);

export default function ReportsPage() {
  const { formatMoney, currency } = useWorkspaceFormat();
  const { hasPermission } = useAuthStore();
  const [range, setRange] = useState<ReportRange>('month');

  const canView = hasPermission('report.view');

  const summaryQuery = useReportSummary(range);
  const summary = summaryQuery.isUnavailable ? undefined : summaryQuery.data;
  const leadSourcesQuery = useLeadSources(range);
  const leadSources = leadSourcesQuery.isUnavailable ? undefined : leadSourcesQuery.data;
  const dealPipelineQuery = useDealPipeline(range);
  const dealPipeline = dealPipelineQuery.isUnavailable ? undefined : dealPipelineQuery.data;
  const conversionQuery = useConversion(range);
  const conversion = conversionQuery.isUnavailable ? undefined : conversionQuery.data;
  const revenueQuery = useRevenue(range);
  const revenue = revenueQuery.isUnavailable ? undefined : revenueQuery.data;
  const userPerformanceQuery = useUserPerformance(range);
  const userPerformance = userPerformanceQuery.isUnavailable ? undefined : userPerformanceQuery.data;

  if (!canView) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">You don&apos;t have permission to view reports</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Reports</h2>
            <p className="text-muted-foreground">Analytics and performance insights</p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <select
              aria-label="Report date range"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              value={range}
              onChange={(e) => setRange(e.target.value as ReportRange)}
            >
              {RANGES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">Deal reports show {currency} records only. Other currencies are not converted.</p>
        {[summaryQuery, leadSourcesQuery, dealPipelineQuery, conversionQuery, revenueQuery, userPerformanceQuery].some(query => query.isError || query.isUnavailable) && <p role="status" className="rounded-lg border border-border bg-muted p-4 text-sm text-muted-foreground">Some reports are unavailable or could not be loaded. Reports require access to their source modules through your role, company settings and subscription.</p>}
        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-info/10 text-info">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Leads</p>
                <p className="text-xl font-bold text-card-foreground">{summary ? summary.leads.total : '—'}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10 text-success">
                <Handshake className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Deals</p>
                <p className="text-xl font-bold text-card-foreground">{summary ? summary.deals.total : '—'}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-brand">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="text-xl font-bold text-card-foreground">{summary ? formatMoney(summary.revenue, summary.currency) : '—'}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-info/10 text-info">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Deal win rate</p>
                <p className="text-xl font-bold text-card-foreground">{conversion ? conversion.deals.winRate : '—'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Revenue Chart */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-card-foreground">Revenue Trend</h3>
            <div className="h-64">
              {revenue?.revenue && revenue.revenue.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenue.revenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="period" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-card)',
                        color: 'var(--color-foreground)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                      }}
                    />
                    <Legend />
                    <Line isAnimationActive={false} type="monotone" dataKey="total" stroke="var(--color-chart-1)" strokeWidth={2} name="Revenue" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">{revenueQuery.isUnavailable ? 'Unavailable with current access' : revenueQuery.isError ? 'Could not load report' : revenueQuery.isPending ? 'Loading report…' : 'No revenue data'}</p>
                </div>
              )}
            </div>
          </div>

          {/* Deal Pipeline Chart */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-card-foreground">Deal Pipeline</h3>
            <div className="h-64">
              {dealPipeline?.pipeline && dealPipeline.pipeline.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dealPipeline.pipeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="stage" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis yAxisId="count" allowDecimals={false} width={32} stroke="var(--color-chart-1)" fontSize={11} />
                    <YAxis yAxisId="value" orientation="right" width={46} tickFormatter={value => Intl.NumberFormat(undefined, { notation: 'compact' }).format(value)} stroke="var(--color-chart-2)" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-card)',
                        color: 'var(--color-foreground)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                      }}
                    />
                    <Legend />
                    <Bar isAnimationActive={false} yAxisId="count" dataKey="count" fill="var(--color-chart-1)" name="Deals" radius={[4, 4, 0, 0]} />
                    <Bar isAnimationActive={false} yAxisId="value" dataKey="totalValue" fill="var(--color-chart-2)" name="Value" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">{dealPipelineQuery.isUnavailable ? 'Unavailable with current access' : dealPipelineQuery.isError ? 'Could not load report' : dealPipelineQuery.isPending ? 'Loading report…' : 'No pipeline data'}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Lead Sources */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-card-foreground">Lead Sources</h3>
            <div className="h-64">
              {leadSources?.sources && leadSources.sources.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      isAnimationActive={false}
                      data={leadSources.sources}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="count"
                      nameKey="name"
                    >
                      {leadSources.sources.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-card)',
                        color: 'var(--color-foreground)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">{leadSourcesQuery.isUnavailable ? 'Unavailable with current access' : leadSourcesQuery.isError ? 'Could not load report' : leadSourcesQuery.isPending ? 'Loading report…' : 'No source data'}</p>
                </div>
              )}
            </div>
          </div>

          {/* User Performance */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-card-foreground">User Performance</h3>
            <div className="h-64">
              {userPerformance?.dealPerformance && userPerformance.dealPerformance.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={userPerformance.dealPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-card)',
                        color: 'var(--color-foreground)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                      }}
                    />
                    <Legend />
                    <Bar isAnimationActive={false} dataKey="won" fill="var(--color-chart-2)" name="Won" radius={[4, 4, 0, 0]} />
                    <Bar isAnimationActive={false} dataKey="deals" fill="var(--color-chart-1)" name="Total Deals" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">{userPerformanceQuery.isUnavailable ? 'Unavailable with current access' : userPerformanceQuery.isError ? 'Could not load report' : userPerformanceQuery.isPending ? 'Loading report…' : 'No performance data'}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Conversion Metrics */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-card-foreground">Conversion Metrics</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-md bg-muted/50 p-4 text-center">
              <p className="text-sm text-muted-foreground">Lead win rate</p>
              <p className="mt-2 text-3xl font-bold text-brand">{conversion ? conversion.leads.conversionRate : '—'}</p>
            </div>
            <div className="rounded-md bg-muted/50 p-4 text-center">
              <p className="text-sm text-muted-foreground">Deal win rate</p>
              <p className="mt-2 text-3xl font-bold text-brand">{conversion ? conversion.deals.winRate : '—'}</p>
            </div>
            <div className="rounded-md bg-muted/50 p-4 text-center">
              <p className="text-sm text-muted-foreground">Won deals</p>
              <p className="mt-2 text-3xl font-bold text-brand">{conversion ? conversion.deals.won : '—'}</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}