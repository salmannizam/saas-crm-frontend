export interface WorkspaceFormat { currency: string; timezone: string; dateFormat: string }
export const DEFAULT_FORMAT: WorkspaceFormat = { currency: 'USD', timezone: 'UTC', dateFormat: 'MM/DD/YYYY' };

export function localDateTime(value: string | Date, timezone: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

export function workspaceWallDate(value: string | Date, timezone: string): Date {
  const wall = localDateTime(value, timezone);
  const [date, time] = wall.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute, second] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, second);
}

export function dateTimeToUtc(value: string, timezone: string): string {
  if (!value) return '';
  if (/Z$|[+-]\d\d:\d\d$/.test(value)) return new Date(value).toISOString();
  const normalized = value.length === 10 ? `${value}T00:00:00` : value.length === 16 ? `${value}:00` : value;
  const wallTime = Date.parse(`${normalized}Z`);
  if (!Number.isFinite(wallTime)) throw new Error('Enter a valid date and time');
  let instant = wallTime;
  for (let i = 0; i < 4; i++) {
    const represented = Date.parse(`${localDateTime(new Date(instant), timezone)}Z`);
    const adjustment = wallTime - represented;
    if (!adjustment) return new Date(instant).toISOString();
    instant += adjustment;
  }
  throw new Error('This time does not exist in the company timezone. Choose another time.');
}

export function money(value: number | undefined | null, currency: string): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' }).format(value);
}

/** Convert provider minor units using the currency's ISO fraction digits. */
export function formatMinorCurrency(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  try {
    const scale = 10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2);
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: code }).format(amount / scale);
  } catch {
    return `${code} ${(amount / 100).toFixed(2)}`;
  }
}

export function displayDate(value: string | Date | undefined | null, settings: WorkspaceFormat, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const local = dateOnly ? value : localDateTime(date, settings.timezone);
  const [year, month, day] = local.slice(0, 10).split('-');
  const formatted = settings.dateFormat === 'DD/MM/YYYY' ? `${day}/${month}/${year}` : settings.dateFormat === 'YYYY-MM-DD' ? `${year}-${month}-${day}` : `${month}/${day}/${year}`;
  return withTime && !dateOnly ? `${formatted}, ${local.slice(11, 16)}` : formatted;
}
