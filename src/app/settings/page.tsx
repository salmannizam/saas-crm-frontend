'use client';

import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useSettings } from '@/hooks/useSettings';
import { useAuthStore } from '@/stores/authStore';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import { MODULES } from '@/lib/permissions';
import { ArrowLeft, Save, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import api, { getApiError } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeStore } from '@/stores/themeStore';

const settingsSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  logo: z.string().optional(),
  currency: z.string().min(1),
  timezone: z.string().min(1),
  dateFormat: z.string().min(1),
  theme: z.enum(['light', 'dark', 'system']),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { hasPermission } = useAuthStore();
  const canView = hasPermission('settings.view');
  const canUpdate = hasPermission('settings.update');
  const { data: settings, isLoading, isError, refetch } = useSettings(canView);
  const client = useQueryClient();
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      companyName: '',
      logo: '',
      currency: 'USD',
      timezone: 'UTC',
      dateFormat: 'MM/DD/YYYY',
      theme: 'system',
    },
  });

  const currentTheme = useWatch({ control, name: 'theme' });

  useEffect(() => {
    if (settings) {
      reset({
        companyName: settings.companyName || '',
        logo: settings.logo || '',
        currency: settings.currency || 'USD',
        timezone: settings.timezone || 'UTC',
        dateFormat: settings.dateFormat || 'MM/DD/YYYY',
        theme: (settings.theme as 'light' | 'dark' | 'system') || 'system',
      });
    }
  }, [settings, reset]);

  const [moduleEdits, setModuleEdits] = useState<Record<string, boolean>>({});
  const enabledModules = { ...settings?.modules, ...moduleEdits };
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const toggleModule = (module: string) => {
    setModuleEdits((prev) => ({
      ...prev,
      [module]: !enabledModules[module],
    }));
  };

  const onSubmit = async (data: SettingsFormData) => {
    if (!canUpdate || isSaving) return;
    setSaveError(''); setNotice('');
    setIsSaving(true);
    try {
      await api.put('/settings', { ...data, modules: enabledModules });
      useThemeStore.getState().setTheme(data.theme);
      setModuleEdits({});
      await client.invalidateQueries({ queryKey: ['settings'] });
      await client.invalidateQueries({ queryKey: ['audit-logs'] });
      await client.invalidateQueries({ queryKey: ['tenants'] });
      setNotice('Settings saved.');
    } catch (error) {
      setSaveError(getApiError(error, 'Failed to save settings').message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!canUpdate || isSaving || isResetting) return;
    if (!confirm('Reset all settings to default? This cannot be undone.')) return;
    setSaveError(''); setNotice(''); setIsResetting(true);
    try {
      await api.post('/settings/reset');
      setModuleEdits({});
      await client.invalidateQueries({ queryKey: ['settings'] });
      await client.invalidateQueries({ queryKey: ['audit-logs'] });
      setNotice('Settings reset.');
    } catch (error) {
      setSaveError(getApiError(error, 'Failed to reset settings').message);
    } finally {
      setIsResetting(false);
    }
  };

  if (!canView) return <DashboardLayout><p role="alert">You do not have permission to view company settings.</p></DashboardLayout>;
  if (isError) return <DashboardLayout><p role="alert">Company settings could not be loaded.</p><Button onClick={() => refetch()}>Try again</Button></DashboardLayout>;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Settings</h2>
            <p className="text-muted-foreground">Manage company settings and modules</p>
            {canUpdate && <Link href="/settings/customization" className="mt-1 inline-block text-sm font-medium text-primary hover:underline">Customize names, fields, pipeline, and modules</Link>}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {saveError && <p role="alert" className="text-danger">{saveError}</p>}
          {notice && <p role="status" className="text-success">{notice}</p>}
          <fieldset disabled={!canUpdate || isSaving || isResetting} className="space-y-6">
          {/* Company Settings */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-card-foreground">Company Information</h3>
            <div className="space-y-4">
              <Input
                label="Company Name"
                placeholder="Acme Corporation"
                error={errors.companyName?.message}
                {...register('companyName')}
              />
              <Input
                label="Logo URL"
                placeholder="https://example.com/logo.png"
                {...register('logo')}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Currency</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register('currency')}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Timezone</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register('timezone')}
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time</option>
                    <option value="America/Chicago">Central Time</option>
                    <option value="America/Denver">Mountain Time</option>
                    <option value="America/Los_Angeles">Pacific Time</option>
                    <option value="Europe/London">London</option>
                    <option value="Europe/Paris">Paris</option>
                    <option value="Asia/Dubai">Dubai</option>
                    <option value="Asia/Kolkata">India</option>
                    <option value="Asia/Singapore">Singapore</option>
                    <option value="Australia/Sydney">Sydney</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Date Format</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register('dateFormat')}
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">Default Theme</label>
                <div className="flex gap-3">
                  {(['light', 'dark', 'system'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setValue('theme', t)}
                      className={`rounded-md border px-4 py-2 text-sm capitalize ${
                        currentTheme === t
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:bg-accent'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Modules */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-card-foreground">Modules</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Enable or disable modules for this CRM instance. Changes take effect immediately.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {MODULES.map((module) => (
                <div
                  key={module}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3 hover:bg-accent/50"
                >
                  <div className="flex items-center gap-3">
                    <Checkbox
                      disabled={['SETTINGS', 'COMPANY'].includes(module)}
                      checked={!!enabledModules[module]}
                      onChange={() => toggleModule(module)}
                    />
                    <span className="text-sm font-medium text-card-foreground">
                      {module.replace(/_/g, ' ')}
                    </span>
                  </div>
                  {enabledModules[module] ? (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs text-success">
                      Enabled
                    </span>
                  ) : (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      Disabled
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="destructive"
              onClick={handleReset}
              isLoading={isResetting}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset to Default
            </Button>
            <div className="flex gap-3">
              <Link href="/dashboard">
                <Button variant="outline" type="button">Cancel</Button>
              </Link>
              <Button type="submit" isLoading={isSaving}>
                <Save className="mr-2 h-4 w-4" />
                Save Settings
              </Button>
            </div>
          </div>
          </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
