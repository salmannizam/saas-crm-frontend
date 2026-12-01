'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { usePublicSettings } from '@/hooks/useSettings';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  LayoutDashboard,
  Users,
  Shield,
  UserCircle,
  Building2,
  Contact,
  Handshake,
  ClipboardList,
  CalendarCheck,
  FileText,
  Receipt,
  Settings,
  BarChart3,
  Plug,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Activity,
  Tag,
  MapPin,
  Mail, Bell, Folder, X,
  BookOpen,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobile?: boolean;
  onNavigate?: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  module: string;
  permissions: string[];
}

export default function Sidebar({ collapsed, onToggle, mobile = false, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { user, hasPermission } = useAuthStore();
  const { data: settings } = usePublicSettings();
  const entityLabels = settings?.customization?.labels;
  const { data: platformAccess } = useQuery({ queryKey: ['platform', 'me'], queryFn: async () => (await api.get('/platform/me')).data.data, retry: false, staleTime: 60_000 });

  const navItems: NavItem[] = [
    { label: 'Notifications', href: '/notifications', icon: <Bell className="h-5 w-5" />, module: 'NOTIFICATIONS', permissions: ['notification.view'] },
    { label: 'Emails', href: '/emails', icon: <Mail className="h-5 w-5" />, module: 'EMAILS', permissions: ['email.template.view', 'email.template.log.view', 'email.template.send', 'email.template.create'] },
    { label: 'Files', href: '/files', icon: <Folder className="h-5 w-5" />, module: 'FILES', permissions: ['file.view'] },
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard className="h-5 w-5" />,
      module: 'DASHBOARD',
      permissions: ['dashboard.view'],
    },
    {
      label: 'Users',
      href: '/users',
      icon: <Users className="h-5 w-5" />,
      module: 'USERS',
      permissions: ['user.view'],
    },
    {
      label: 'Roles',
      href: '/roles',
      icon: <Shield className="h-5 w-5" />,
      module: 'ROLES',
      permissions: ['role.view'],
    },
    {
      label: 'Offices',
      href: '/offices',
      icon: <MapPin className="h-5 w-5" />,
      module: 'OFFICES',
      permissions: ['office.view'],
    },
    {
      label: 'Products & plans',
      href: '/products',
      icon: <Building2 className="h-5 w-5" />,
      module: 'SETTINGS',
      permissions: ['dashboard.view'],
    },
    {
      label: entityLabels?.leads || 'Leads',
      href: '/leads',
      icon: <UserCircle className="h-5 w-5" />,
      module: 'LEADS',
      permissions: ['lead.view'],
    },
    {
      label: entityLabels?.customers || 'Customers',
      href: '/customers',
      icon: <Building2 className="h-5 w-5" />,
      module: 'CUSTOMERS',
      permissions: ['customer.view'],
    },
    {
      label: entityLabels?.contacts || 'Contacts',
      href: '/contacts',
      icon: <Contact className="h-5 w-5" />,
      module: 'CONTACTS',
      permissions: ['contact.view'],
    },
    {
      label: entityLabels?.deals || 'Deals',
      href: '/deals',
      icon: <Handshake className="h-5 w-5" />,
      module: 'DEALS',
      permissions: ['deal.view'],
    },
    ...(['clinic', 'hospital'].includes(settings?.customization?.businessType || '') ? [{ label: 'Appointments', href: '/clinic/appointments', icon: <CalendarCheck className="h-5 w-5" />, module: 'INDUSTRY', permissions: ['appointment.view'] }] : []),
    ...(settings?.customization?.businessType === 'real_estate' ? [
      { label: 'Properties', href: '/real-estate/properties', icon: <Building2 className="h-5 w-5" />, module: 'INDUSTRY', permissions: ['property.view'] },
      { label: 'Buyer requirements', href: '/real-estate/buyers', icon: <Users className="h-5 w-5" />, module: 'INDUSTRY', permissions: ['property.view'] },
      { label: 'Site visits', href: '/real-estate/site-visits', icon: <CalendarDays className="h-5 w-5" />, module: 'INDUSTRY', permissions: ['site_visit.view'] },
    ] : []),
    {
      label: 'Tasks',
      href: '/tasks',
      icon: <ClipboardList className="h-5 w-5" />,
      module: 'TASKS',
      permissions: ['task.view'],
    },
    {
      label: 'Follow-ups',
      href: '/follow-ups',
      icon: <CalendarCheck className="h-5 w-5" />,
      module: 'FOLLOWUPS',
      permissions: ['followup.view'],
    },
    {
      label: 'Quotations',
      href: '/quotations',
      icon: <FileText className="h-5 w-5" />,
      module: 'QUOTATIONS',
      permissions: ['quotation.view'],
    },
    {
      label: 'Products & services',
      href: '/quotations/catalog',
      icon: <FileText className="h-5 w-5" />,
      module: 'QUOTATIONS',
      permissions: ['quotation.catalog.view'],
    },
    {
      label: 'Invoices',
      href: '/invoices',
      icon: <Receipt className="h-5 w-5" />,
      module: 'INVOICES',
      permissions: ['invoice.view'],
    },
    {
      label: 'Reports',
      href: '/reports',
      icon: <BarChart3 className="h-5 w-5" />,
      module: 'REPORTS',
      permissions: ['report.view'],
    },
    // In your Sidebar component, add these items:

    {
      label: 'Calendar',
      href: '/calendar',
      icon: <CalendarDays className="h-4 w-4" />,
      module: 'TASKS', // or create a new module
      permissions: ['task.view'],
    },




    {
      label: 'Tags',
      href: '/tags',
      icon: <Tag className="h-4 w-4" />,
      module: 'TAGS',
      permissions: ['tag.view'],
    },

    {
      label: 'Activities',
      href: '/activities',
      icon: <Activity className="h-4 w-4" />,
      module: 'ACTIVITIES',
      permissions: ['activity.view'],
    },

    {
      label: 'Audit Logs',
      href: '/audit-logs',
      icon: <Shield className="h-4 w-4" />,
      module: 'AUDIT_LOGS',
      permissions: ['auditlog.view'],
    },

    {
      label: 'Integrations',
      href: '/integrations',
      icon: <Plug className="h-5 w-5" />,
      module: 'INTEGRATIONS',
      permissions: ['integration.view'],
    },
    {
      label: 'Settings',
      href: '/settings',
      icon: <Settings className="h-5 w-5" />,
      module: 'SETTINGS',
      permissions: ['settings.view'],
    },
  ];

  const visibleItems = navItems.filter((item) => {
    if (settings?.modules?.[item.module as keyof typeof settings.modules] !== true) return false;

    // Check permissions
    return item.permissions.some((perm) => hasPermission(perm));
  });

  if (platformAccess?.role) visibleItems.unshift({ label: 'Platform admin', href: '/platform', icon: <Shield className="h-5 w-5" />, module: 'PLATFORM', permissions: [] });
  visibleItems.push({ label: 'Company guide', href: '/company-guide', icon: <BookOpen className="h-5 w-5" />, module: 'COMPANY_GUIDE', permissions: [] });

  return (
    <aside
      className={cn(
        'flex-col border-r border-border bg-card transition-[width] duration-200',
        mobile ? 'flex h-dvh w-full' : 'fixed left-0 top-0 z-40 hidden h-dvh lg:flex',
        !mobile && (collapsed ? 'w-16' : 'w-64')
      )}
    >
      {/* Logo area */}
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        {!collapsed && (
          <span className="text-lg font-semibold text-card-foreground truncate">
            {settings?.companyName || 'CRM'}
          </span>
        )}
        <button
          onClick={onToggle}
          aria-label={mobile ? 'Close navigation' : collapsed ? 'Expand navigation' : 'Collapse navigation'}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          {mobile ? <X className="h-5 w-5" /> : collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2 py-4">
        {[
          { label: 'Overview', routes: ['/dashboard', '/platform', '/reports'] },
          { label: 'Relationships', routes: ['/leads', '/customers', '/contacts', '/deals'] },
          { label: 'Workspace', routes: ['/tasks', '/follow-ups', '/calendar', '/clinic/appointments', '/real-estate/properties', '/real-estate/buyers', '/real-estate/site-visits', '/emails', '/notifications', '/files', '/activities'] },
          { label: 'Commerce', routes: ['/quotations', '/quotations/catalog', '/invoices', '/products'] },
          { label: 'Help and setup', routes: ['/company-guide'] },
          { label: 'Administration', routes: ['/users', '/roles', '/offices', '/tags', '/audit-logs', '/integrations', '/settings'] },
        ].map(group => {
          const items = group.routes.flatMap(route => visibleItems.filter(item => item.href === route));
          if (!items.length) return null;
          return <div key={group.label} className="mb-5 last:mb-0">
            {!collapsed && <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{group.label}</p>}
            <ul className="space-y-1">{items.map(item => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return <li key={item.href}><Link href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={cn('relative flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors [&_svg]:h-[18px] [&_svg]:w-[18px]',
                  active ? 'bg-brand-soft text-brand before:absolute before:left-0 before:top-3 before:bottom-3 before:w-0.5 before:rounded-full before:bg-brand' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  collapsed && 'justify-center px-2')}>
                <span className="shrink-0">{item.icon}</span>{!collapsed && <span className="truncate">{item.label}</span>}
              </Link></li>;
            })}</ul>
          </div>;
        })}
      </nav>

      {/* User info at bottom */}
      {!collapsed && user && (
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
              {user.firstName?.[0] || 'U'}
              {user.lastName?.[0]}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-card-foreground">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-muted-foreground">{user.roleName}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
