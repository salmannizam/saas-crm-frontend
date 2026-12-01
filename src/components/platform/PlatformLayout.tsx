'use client';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

const links = [['Overview','/platform'],['Products','/platform/products'],['Plans','/platform/plans'],['Subscriptions','/platform/subscriptions'],['Support','/platform/support'],['Audit history','/platform/audit-logs'],['Security','/platform/security'],['Payment gateways','/platform/gateways'],['Company guide','/company-guide']];
export default function PlatformLayout({children}:{children:React.ReactNode}) {
  const path=usePathname();
  const access=useQuery({queryKey:['platform','me'],queryFn:async()=>(await api.get('/platform/me')).data.data,retry:false});
  return <div className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4"><div><Link href="/platform" className="mr-4 text-xs text-muted-foreground">← Platform dashboard</Link><Link href="/platform" className="font-semibold">Platform console</Link><p className="text-xs text-muted-foreground">SaaS operations</p></div><nav aria-label="Platform navigation" className="flex w-full gap-1 overflow-x-auto pb-1 md:order-last">{links.map(([label,href])=><Link key={href} href={href} aria-current={path===href?'page':undefined} className={`shrink-0 rounded-lg px-3 py-2.5 text-sm ${path===href?'bg-brand-soft text-brand font-medium':'text-muted-foreground hover:bg-accent'}`}>{label}</Link>)}</nav><div className="flex items-center gap-3"><span className="text-xs capitalize text-muted-foreground">{access.data?.role||''}</span><ThemeToggle /></div></div></header><main className="app-content mx-auto min-w-0 max-w-7xl p-4 sm:p-6 lg:p-8">{access.isError?<div role="alert" className="rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm">An authenticated platform staff account is required to use this area.</div>:access.isLoading?<p className="text-sm text-muted-foreground">Checking platform access…</p>:children}</main></div>;
}
