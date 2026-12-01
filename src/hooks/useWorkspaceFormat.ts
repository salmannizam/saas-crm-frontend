import { usePublicSettings } from './useSettings';
import { DEFAULT_FORMAT, dateTimeToUtc, displayDate, localDateTime, money } from '@/lib/workspace-format';

export function useWorkspaceFormat() {
  const { data } = usePublicSettings();
  const settings = {
    currency: data?.currency || DEFAULT_FORMAT.currency,
    timezone: data?.timezone || DEFAULT_FORMAT.timezone,
    dateFormat: data?.dateFormat || DEFAULT_FORMAT.dateFormat,
  };
  return {
    ...settings,
    formatMoney: (value: number | null | undefined, currency = settings.currency) => money(value, currency),
    formatDate: (value: string | Date | undefined | null, withTime = false) => displayDate(value, settings, withTime),
    toLocalInput: (value: string | undefined) => value ? localDateTime(value, settings.timezone).slice(0, 16) : '',
    toUtc: (value: string) => dateTimeToUtc(value, settings.timezone),
  };
}
