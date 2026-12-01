'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useDashboardStats, useDashboardOverview, useRecentActivity, useUpcomingTasks } from '@/hooks/useDashboard';
import { useAuthStore } from '@/stores/authStore';

import { Users, UserPlus, Handshake, CheckCircle, XCircle, DollarSign, ClipboardList, TrendingUp, TrendingDown, Clock } from 'lucide-react';

function StatCard({
  title,
  value,
  icon,
  trend,
  trendUp,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-card-foreground">{value}</p>
          {trend && (
            <div className={`mt-2 flex items-center text-sm ${trendUp ? 'text-success' : 'text-danger'}`}>
              {trendUp ? <TrendingUp className="mr-1 h-4 w-4" /> : <TrendingDown className="mr-1 h-4 w-4" />}
              {trend}
            </div>
          )}
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { formatDate, formatMoney, currency } = useWorkspaceFormat();
  const { user } = useAuthStore();
  const { data: stats, isLoading: statsLoading, isError: statsFailed, isUnavailable: statsUnavailable } = useDashboardStats();
  const { data: overview, isLoading: overviewLoading, isError: overviewFailed, isUnavailable: overviewUnavailable } = useDashboardOverview();
  const { data: activities, isLoading: activitiesLoading, isError: activitiesFailed, isUnavailable: activitiesUnavailable } = useRecentActivity(10);
  const { data: upcomingTasks, isLoading: tasksLoading, isError: tasksFailed, isUnavailable: tasksUnavailable } = useUpcomingTasks(7);

  const statsError = statsFailed || statsUnavailable;
  const overviewError = overviewFailed || overviewUnavailable;
  const activitiesError = activitiesFailed || activitiesUnavailable;
  const tasksError = tasksFailed || tasksUnavailable;
  const isLoading = statsLoading || overviewLoading;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="dashboard-intro rounded-xl border border-border p-5 sm:p-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-teal">Workspace overview</p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome back, {user?.firstName}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>

        {(statsError || overviewError) && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Some metrics are unavailable. They require access to every source module; your role, company settings and subscription determine access.</p>}
        <p className="text-xs text-muted-foreground">Deal overview and revenue show {currency} records only. Other currencies are not converted.</p>
        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
                  <div className="h-4 w-24 rounded bg-muted animate-pulse mb-4" />
                  <div className="h-8 w-16 rounded bg-muted animate-pulse" />
                </div>
              ))}
            </>
          ) : (
            <>
              <StatCard
                title="Total Leads"
                value={statsError ? '—' : stats?.totalLeads ?? 0}
                icon={<Users className="h-6 w-6" />}
                trend={overviewError ? undefined : `+${overview?.newLeads ?? 0} new`}
                trendUp={true}
              />
              <StatCard
                title="Total Customers"
                value={statsError ? '—' : stats?.totalCustomers ?? 0}
                icon={<UserPlus className="h-6 w-6" />}
              />
              <StatCard
                title="Total Deals"
                value={statsError ? '—' : stats?.totalDeals ?? 0}
                icon={<Handshake className="h-6 w-6" />}
                trend={overviewError ? undefined : `${overview?.wonDeals ?? 0} won`}
                trendUp={true}
              />
              <StatCard
                title="Pending Tasks"
                value={overviewError ? '—' : overview?.pendingTasks ?? 0}
                icon={<ClipboardList className="h-6 w-6" />}
              />
            </>
          )}
        </div>

        {/* Secondary Stats */}
        {!isLoading && !overviewError && overview && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Won Deals</p>
                  <p className="text-xl font-bold text-card-foreground">{overview.wonDeals}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-danger/10 text-danger">
                  <XCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Lost Deals</p>
                  <p className="text-xl font-bold text-card-foreground">{overview.lostDeals}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-xl font-bold text-card-foreground">
                    {formatMoney(overview.totalRevenue, overview.currency)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Two Column Layout */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Activity */}
          <div className="rounded-lg border border-border bg-card shadow-sm">
            <div className="border-b border-border p-4">
              <h3 className="font-semibold text-card-foreground">Recent Activity</h3>
            </div>
            <div className="p-4">
              {activitiesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 rounded bg-muted animate-pulse" />
                  ))}
                </div>
              ) : activitiesError ? <p role="alert" className="py-8 text-center text-sm text-danger">Activity is unavailable or could not be loaded.</p> : activities && activities.length > 0 ? (
                <div className="space-y-3">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 rounded-md p-3 hover:bg-accent"
                    >
                      <Clock className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-card-foreground">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {activity.createdAt
                            ? formatDate(activity.createdAt, true)
                            : 'Just now'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No recent activity<br /><span className="mt-1 inline-block text-xs">Workspace updates will appear here.</span></p>
              )}
            </div>
          </div>

          {/* Upcoming Tasks */}
          <div className="rounded-lg border border-border bg-card shadow-sm">
            <div className="border-b border-border p-4">
              <h3 className="font-semibold text-card-foreground">Upcoming Tasks (7 days)</h3>
            </div>
            <div className="p-4">
              {tasksLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 rounded bg-muted animate-pulse" />
                  ))}
                </div>
              ) : tasksError ? <p role="alert" className="py-8 text-center text-sm text-danger">Tasks are unavailable or could not be loaded.</p> : upcomingTasks && upcomingTasks.length > 0 ? (
                <div className="space-y-3">
                  {upcomingTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md p-3 hover:bg-accent"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-card-foreground truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Due {task.dueDate
                            ? formatDate(task.dueDate)
                            : 'Soon'}
                        </p>
                      </div>
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                          task.priority === 'HIGH'
                            ? 'bg-danger/10 text-danger'
                            : task.priority === 'MEDIUM'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">You’re all caught up<br /><span className="mt-1 inline-block text-xs">No tasks are due in the next seven days.</span></p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}