export const MODULES = [
  'DASHBOARD',
  'USERS',
  'ROLES',
  'OFFICES',
  'LEADS',
  'CUSTOMERS',
  'CONTACTS',
  'DEALS',
  'TASKS',
  'FOLLOWUPS',
  'NOTES',
  'FILES',
  'QUOTATIONS',
  'INVOICES',
  'ACTIVITIES',
  'NOTIFICATIONS',
  'REPORTS',
  'COMMENTS',
  'INTEGRATIONS',
  'SAVED_FILTERS',
  'TAGS',
  'AUDIT_LOGS',
  'COMPANY',
  'SETTINGS',
  'EMAILS',
  'INDUSTRY',
] as const;

export function getModuleFromPermission(permission: string): string {
  return permission.split('.')[0];
}

export function getActionFromPermission(permission: string): string {
  if (permission === 'record.access_all') return 'Access all company records';
  return permission.split('.').slice(1).join(' ');
}
