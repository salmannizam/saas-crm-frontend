'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Building2, CircleHelp, CreditCard, HeartPulse, Home, ListChecks, ShieldCheck } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import PlatformLayout from '@/components/platform/PlatformLayout';
import api from '@/lib/api';

type GuideLink = { title: string; href: string; what: string; next: string };

function GuideCard({ item }: { item: GuideLink }) {
  return (
    <Link href={item.href} className="group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/50 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
      <span className="font-semibold text-card-foreground">{item.title}</span>
      <span className="mt-2 text-sm leading-6 text-muted-foreground">{item.what}</span>
      <span className="mt-auto flex items-start gap-2 pt-4 text-sm text-foreground"><ArrowRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span><strong>Next:</strong> {item.next}</span></span>
    </Link>
  );
}

function Section({ id, title, intro, icon: Icon, items }: { id: string; title: string; intro: string; icon: typeof BookOpen; items: GuideLink[] }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-4">
      <div className="flex items-start gap-3"><span className="rounded-lg bg-brand-soft p-2 text-brand"><Icon aria-hidden="true" className="h-5 w-5" /></span><div><h2 className="text-xl font-semibold">{title}</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">{intro}</p></div></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{items.map((item) => <GuideCard key={item.href + item.title} item={item} />)}</div>
    </section>
  );
}

const setupItems: GuideLink[] = [
  { title: 'Companies', href: '/companies', what: 'Create a workspace, switch between the companies your account belongs to, and open company membership controls.', next: 'Create or open a company, then choose its industry and complete the company profile.' },
  { title: 'Company settings', href: '/settings', what: 'Set the company name, currency, timezone, date format, theme, and which subscribed modules are visible.', next: 'Save the company defaults before entering records; check that the chosen currency and timezone are correct.' },
  { title: 'Customization', href: '/settings/customization', what: 'Choose a business preset, adjust labels and supported fields, and configure available lead and deal statuses.', next: 'Save, then try creating and editing a sample record to confirm the form matches your workflow.' },
  { title: 'Offices', href: '/offices', what: 'Create the company’s office structure where enabled; office membership affects access to office-scoped records.', next: 'Add offices before inviting staff who should be limited to a particular office.' },
  { title: 'Roles', href: '/roles', what: 'Create or adjust CRM roles and choose the permissions a role receives.', next: 'Create roles before inviting staff, then review the permissions with a restricted test account.' },
  { title: 'Users and members', href: '/users', what: 'Invite people, assign roles and offices, and manage company access.', next: 'Send invitations after roles and offices are ready; confirm each invitee accepts using the intended email address.' },
  { title: 'Your profile', href: '/profile', what: 'Review and update your own account profile and security settings.', next: 'Keep your recovery email and account details current; sign out after using a shared device.' },
  { title: 'Plans and billing', href: '/plans', what: 'Review eligible subscription plans and choose a plan for the company. Company owners can open billing from Companies.', next: 'Choose a plan that includes the required industry, modules, seats and limits; complete checkout before relying on paid features.' },
  { title: 'Company audit log', href: '/audit-logs', what: 'Review recorded changes and who performed them, subject to the signed-in user’s permissions.', next: 'Use it to investigate an unexpected edit or verify that a sensitive change was recorded.' },
];

const crmItems: GuideLink[] = [
  { title: 'Dashboard and reports', href: '/dashboard', what: 'See the CRM overview. Reports show available summaries using the company’s records and access rights.', next: 'Use the dashboard to choose the next task; open a report when you need a specific view.' },
  { title: 'Leads', href: '/leads', what: 'Track prospective customers, assign an owner, record progress, and follow up.', next: 'Create or import a lead, assign it, add a task or follow-up, and convert it when it is ready.' },
  { title: 'Customers and contacts', href: '/customers', what: 'Keep company/customer records and their related people. Use duplicate review pages before merging repeated records.', next: 'Convert a qualified lead or create a customer, then add contacts and preserve communication preferences.' },
  { title: 'Duplicate review', href: '/customers/duplicates', what: 'Review possible duplicate customers, leads or contacts and choose which record to keep before merging.', next: 'Check ownership and linked records carefully; merges archive the duplicate and move supported relationships to the selected primary record.' },
  { title: 'Deals', href: '/deals', what: 'Track sales opportunities through the configured deal stages and record whether each is open, won or lost.', next: 'Attach a deal to the relevant customer and update its stage as the opportunity progresses.' },
  { title: 'Tasks, follow-ups and calendar', href: '/tasks', what: 'Coordinate assigned work, due dates, reminders and scheduled follow-ups.', next: 'Create the next action when a lead, customer or deal needs attention; review overdue items in Tasks and Calendar.' },
  { title: 'Quotations and catalog', href: '/quotations', what: 'Prepare quotations using manual line items or active catalog items. Catalog records have one base price and currency.', next: 'Confirm the document currency and prices, send or record the quotation, then create an invoice when appropriate.' },
  { title: 'Invoices', href: '/invoices', what: 'Review invoice details, saved line items and payment status.', next: 'Create from the relevant quotation when possible, then record payment updates after confirming the actual payment.' },
  { title: 'Email, notifications and files', href: '/emails', what: 'Use configured email templates and delivery history, review in-app notifications, and attach or access authorized files.', next: 'Check delivery status after sending; store only business files and verify access before sharing links.' },
  { title: 'Activities, tags and integrations', href: '/activities', what: 'Review recorded activity, organize records with tags, and manage configured lead-ingestion integrations.', next: 'Use activity history to understand recent work; test an integration with a non-production lead before relying on it.' },
  { title: 'Quick search', href: '/dashboard', what: 'Use the search control in the workspace header to find supported CRM records and pages you are allowed to access.', next: 'Open a result to continue working on that record; results follow your access scope.' },
];

const industryItems: GuideLink[] = [
  { title: 'Clinic appointments', href: '/clinic/appointments', what: 'Schedule appointments, manage practitioner availability and track reschedules or cancellations when the company plan enables clinic workflows.', next: 'Set up staff and booking details, then confirm appointment reminders and follow-ups.' },
  { title: 'Real-estate properties', href: '/real-estate/properties', what: 'Maintain property availability and details for real-estate workflows.', next: 'Add current properties, then associate buyer requirements and site visits.' },
  { title: 'Buyer requirements and site visits', href: '/real-estate/buyers', what: 'Record what a buyer is looking for, match properties and coordinate viewings.', next: 'Keep availability current and update a visit after it is completed, rescheduled or cancelled.' },
  { title: 'General and call-center workflows', href: '/leads', what: 'Use leads, assignment, tasks and follow-ups for general sales or enquiry handling.', next: 'Choose the suitable plan and configure labels/statuses. Telephony, dialers and a unified call inbox are not included.' },
];

const platformItems: GuideLink[] = [
  { title: 'Overview and companies', href: '/platform', what: 'Search company tenants and review their status from the SaaS control plane.', next: 'Review a tenant before changing its service status; platform support does not change the tenant’s CRM records.' },
  { title: 'Products', href: '/platform/products', what: 'Control whether SaaS products are available in the customer catalog.', next: 'Make the product available before publishing plans that depend on it.' },
  { title: 'Plans', href: '/platform/plans', what: 'Configure plan price, currency, billing interval, trial, eligible industries, features and limits.', next: 'Save a draft, validate its limits and eligible industries, then publish. Create a new version for changed terms.' },
  { title: 'Payment gateways', href: '/platform/gateways', what: 'Choose the primary and fallback gateway and configure failure thresholds; provider secrets remain in server environment settings.', next: 'Use test credentials in staging, test webhooks and duplicate/outage cases, then separately configure live credentials.' },
  { title: 'Subscriptions', href: '/platform/subscriptions', what: 'Review company subscription state, billing periods and provider-linked subscription records.', next: 'Investigate the provider event and payment history before taking a billing action.' },
  { title: 'Support', href: '/platform/support', what: 'Review and handle platform support requests.', next: 'Record the case and apply only the platform action your role permits.' },
  { title: 'Audit history', href: '/platform/audit-logs', what: 'Review platform-level administrative events and the actor who performed them.', next: 'Use this when investigating a plan, tenant or privileged-access change.' },
  { title: 'Security events', href: '/platform/security', what: 'Review API authentication and mutation security events, including request metadata.', next: 'Use request IDs and timestamps when correlating events with protected operational logs.' },
];

export default function AdminGuidePage() {
  const access = useQuery({ queryKey: ['platform', 'me'], queryFn: async () => (await api.get('/platform/me')).data.data, retry: false, staleTime: 60_000 });
  const isPlatformStaff = Boolean(access.data?.role);
  const content = (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="bg-gradient-to-r from-brand-soft via-card to-teal-500/10 p-5 sm:p-8">
          <div className="flex items-start gap-3"><BookOpen aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-brand" /><div><p className="text-sm font-medium text-brand">Company guide</p><h1 className="mt-1 text-2xl font-semibold sm:text-3xl">A guide for your company workspace</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">For everyone in the company: learn the daily CRM workflows, find the right pages, and see what to do next. Company setup instructions are included for people with the required permissions.</p></div></div>
          <div className="mt-5 flex flex-wrap gap-2">{[['Company setup','#company-setup'],['Daily CRM work','#daily-work'],['Industry workflows','#industry-work'],...(isPlatformStaff ? [['Platform administration','#platform-admin']] : [])].map(([label,href])=><a key={href} href={href} className="rounded-full border border-border bg-card/80 px-3 py-2 text-sm hover:border-brand/50">{label}</a>)}</div>
        </div>
        <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-3 sm:p-6">
          <div className="flex gap-3"><Building2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" /><p className="text-sm leading-6"><strong>Company team</strong><br />Uses the CRM pages allowed by its role and company plan.</p></div>
          <div className="flex gap-3"><ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" /><p className="text-sm leading-6"><strong>Platform admin</strong><br />Runs SaaS products, plans, billing access and platform support.</p></div>
          <div className="flex gap-3"><CircleHelp aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" /><p className="text-sm leading-6"><strong>Access note</strong><br />A platform role does not automatically grant a company’s tenant permissions.</p></div>
        </div>
      </section>

      <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm leading-6 text-muted-foreground"><strong className="text-foreground">Recommended order:</strong> select the company and industry → configure company settings and labels → set up offices and roles → invite users → add/import records → assign follow-ups → use quotations and invoices as needed.</div>

      <Section id="company-setup" title="1. Set up a company workspace" intro="Company owners and administrators can use these setup steps when their role allows it. Other team members can use this guide to understand how their workspace is organized." icon={Building2} items={setupItems} />
      <Section id="daily-work" title="2. Run daily CRM work" intro="Use these pages to move a prospect from first contact to an active customer and keep the next action visible." icon={ListChecks} items={crmItems} />
      <Section id="industry-work" title="3. Use the industry workspace" intro="Industry-specific pages are available when the company’s business type and plan enable them. Keep the company’s process within the features shown here." icon={Home} items={industryItems} />

      <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5"><div className="flex gap-3"><HeartPulse aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" /><div><h2 className="font-semibold">Healthcare scope</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Clinic scheduling and follow-ups do not constitute an electronic health-record system. Do not store diagnoses, prescriptions, lab results or other sensitive clinical records in ordinary CRM fields or notes.</p></div></div></section>

      {isPlatformStaff && <Section id="platform-admin" title="4. Operate the SaaS platform" intro="Use the platform console for the product catalog, subscription plans, billing-provider routing and platform-level review. Changes here affect what companies can buy or access." icon={CreditCard} items={platformItems} />}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6"><h2 className="text-lg font-semibold">Important boundaries</h2><ul className="mt-3 grid gap-2 text-sm leading-6 text-muted-foreground sm:grid-cols-2"><li>Plan limits and module access are enforced by the server; hiding a menu item is not a substitute for subscription access.</li><li>Changing a plan does not automatically convert currencies or move existing recurring mandates between providers.</li><li>Platform admins can open a reason-bound, time-limited company-admin emulation session from the platform dashboard. It opens in a separate tab and is recorded in platform audit history.</li><li>Before launch, complete the staging checks for payment providers, email, private files, backups, monitoring and recovery described in the project README.</li></ul><Link href={isPlatformStaff ? '/platform' : '/dashboard'} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline">Return to {isPlatformStaff ? 'platform console' : 'workspace'}<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></section>
    </div>
  );

  return isPlatformStaff ? <PlatformLayout>{content}</PlatformLayout> : <DashboardLayout>{content}</DashboardLayout>;
}
