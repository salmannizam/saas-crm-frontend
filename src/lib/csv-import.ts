import type {
  CustomEntity,
  CustomField,
  WorkspaceCustomization,
} from '../types/customization';
import {
  dateTimeToUtc,
  localDateTime,
  type WorkspaceFormat,
} from './workspace-format';

export interface ImportColumn {
  key: string;
  label?: string;
  required?: boolean;
  type?:
    | 'text'
    | 'number'
    | 'date'
    | 'email'
    | 'id'
    | 'checkbox'
    | 'dropdown'
    | 'multi_select';
  field?: CustomField;
  options?: string[];
  min?: number;
  max?: number;
}
export interface CsvRow {
  row: number;
  values: string[];
}
export interface CheckedRow {
  row: number;
  data: Record<string, unknown>;
  errors: string[];
}
export interface ImportBatch {
  running: boolean;
  states: Map<number, { status: 'success' | 'unknown'; message?: string }>;
}
export interface ImportError {
  row: number;
  message: string;
  uncertain?: boolean;
}
const CORE: Record<CustomEntity, ImportColumn[]> = {
  leads: [
    { key: 'name', required: true },
    { key: 'email', type: 'email' },
    { key: 'phone' },
    { key: 'company' },
    { key: 'source' },
    { key: 'notes' },
    { key: 'assignedTo', type: 'id' },
  ],
  customers: [
    { key: 'name', required: true },
    { key: 'email', type: 'email' },
    { key: 'phone' },
    { key: 'company' },
    { key: 'industry' },
    { key: 'address' },
    { key: 'city' },
    { key: 'state' },
    { key: 'country' },
    { key: 'website' },
  ],
  contacts: [
    { key: 'firstName', required: true },
    { key: 'lastName' },
    { key: 'email', required: true, type: 'email' },
    { key: 'phone' },
    { key: 'designation' },
    { key: 'customerId', required: true, type: 'id' },
    { key: 'isPrimary', type: 'checkbox' },
  ],
  deals: [
    { key: 'title', required: true },
    { key: 'customerId', required: true, type: 'id' },
    { key: 'ownerId', type: 'id' },
    { key: 'stage', type: 'dropdown' },
    { key: 'value', type: 'number', min: 0 },
    { key: 'currency' },
    { key: 'probability', type: 'number', min: 0, max: 100 },
    { key: 'expectedCloseDate', type: 'date' },
    { key: 'description' },
  ],
};

/** Decode before parsing so invalid UTF-8 does not silently replace record text. */
export async function readImportCsv(
  file: Pick<Blob, 'size' | 'arrayBuffer'>,
): Promise<{ headers: string[]; rows: CsvRow[] }> {
  if (file.size > 5 * 1024 * 1024)
    throw new Error('CSV must be smaller than 5 MB');
  const bytes = await file.arrayBuffer();
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Use a valid UTF-8 CSV file');
  }
  return parseImportCsv(text);
}

/** Strict comma-separated CSV with source line numbers for error reports. */
export function parseImportCsv(text: string): {
  headers: string[];
  rows: CsvRow[];
} {
  if (text.length > 5 * 1024 * 1024)
    throw new Error('CSV must be smaller than 5 MB');
  if (text.includes('\0'))
    throw new Error('Use a UTF-8 CSV file without null characters');
  text = text.replace(/^\uFEFF/, '');
  const records: CsvRow[] = [];
  let values: string[] = [],
    cell = '',
    quoted = false,
    closed = false,
    line = 1,
    rowLine = 1;
  const finishCell = () => {
    values.push(cell);
    cell = '';
    closed = false;
  };
  const finishRow = () => {
    finishCell();
    if (values.some((value) => value.trim()))
      records.push({ row: rowLine, values });
    values = [];
    if (records.length > 251)
      throw new Error('Import up to 250 rows at a time');
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        cell += char;
        if (char === '\n' || (char === '\r' && text[i + 1] !== '\n')) line++;
      }
    } else if (char === ',') finishCell();
    else if (char === '\n' || char === '\r') {
      finishRow();
      if (char === '\r' && text[i + 1] === '\n') i++;
      line++;
      rowLine = line;
    } else if (char === '"') {
      if (cell.length || closed)
        throw new Error(`Unexpected quote on CSV line ${line}`);
      quoted = true;
    } else {
      if (closed)
        throw new Error(
          `Unexpected text after closing quote on CSV line ${line}`,
        );
      cell += char;
    }
  }
  if (quoted)
    throw new Error(`Unclosed quoted field starting near CSV line ${rowLine}`);
  finishRow();
  if (records.length < 2)
    throw new Error('CSV needs a header and at least one data row');
  const headers = records[0].values.map((value) => value.trim());
  if (
    headers.some((header) => !header) ||
    new Set(headers.map((header) => header.toLowerCase())).size !==
      headers.length
  )
    throw new Error('CSV column names must be present and unique');
  const rows = records.slice(1);
  for (const row of rows)
    if (row.values.length !== headers.length)
      throw new Error(
        `CSV line ${row.row} has ${row.values.length} columns; expected ${headers.length}`,
      );
  return { headers, rows };
}

export function importColumns(
  entity: CustomEntity,
  config: WorkspaceCustomization,
): ImportColumn[] {
  return [
    ...CORE[entity].map((column) =>
      column.key === 'stage'
        ? { ...column, options: config.dealStages.map((stage) => stage.key) }
        : column,
    ),
    ...[...config.fields[entity]]
      .sort((a, b) => a.order - b.order)
      .map((field) => ({
        key: `customFields.${field.key}`,
        label: field.label,
        required: field.required,
        type: field.type,
        field,
        options: field.options,
      })),
  ];
}
export function autoImportMapping(
  headers: string[],
  columns: ImportColumn[],
): Record<string, string> {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return Object.fromEntries(
    columns
      .filter((column) => !column.field || column.field.visible)
      .map((column) => {
        const candidates = [
          column.key,
          column.label || '',
          column.field?.key || '',
        ]
          .filter(Boolean)
          .map(normalize);
        const matches = headers.filter((header) =>
          candidates.includes(normalize(header)),
        );
        return [column.key, matches.length === 1 ? matches[0] : ''];
      }),
  );
}

export function importDate(
  value: string,
  settings: WorkspaceFormat,
  calendarOnly = false,
): string {
  let normalized = value.trim().replace(' ', 'T');
  const local = /^(\d{2})\/(\d{2})\/(\d{4})(.*)$/.exec(normalized);
  if (local) {
    if (!['DD/MM/YYYY', 'MM/DD/YYYY'].includes(settings.dateFormat))
      throw new Error('Use YYYY-MM-DD dates');
    const [, first, second, year, rest] = local;
    normalized = `${year}-${settings.dateFormat === 'DD/MM/YYYY' ? second : first}-${settings.dateFormat === 'DD/MM/YYYY' ? first : second}${rest}`;
  }
  const parts =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/.exec(
      normalized,
    );
  if (!parts)
    throw new Error(
      'Use YYYY-MM-DD or an ISO date/time (or the company date format)',
    );
  const [
    ,
    year,
    month,
    day,
    hour = '00',
    minute = '00',
    second = '00',
    fraction = '',
    offset,
  ] = parts;
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() + 1 !== Number(month) ||
    date.getUTCDate() !== Number(day) ||
    Number(hour) > 23 ||
    Number(minute) > 59 ||
    Number(second) > 59
  )
    throw new Error('Enter a valid calendar date and time');
  if (offset) {
    const instant = new Date(
      `${year}-${month}-${day}T${hour}:${minute}:${second}${fraction}${offset}`,
    );
    if (!Number.isFinite(instant.getTime()))
      throw new Error('Enter a valid timezone offset');
    return instant.toISOString();
  }
  if (!parts[4] && calendarOnly) return `${year}-${month}-${day}`;
  const wall = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
  const utc = dateTimeToUtc(wall, settings.timezone);
  // Do not silently choose one of two instants during a daylight-saving fold.
  for (const hours of [-48, -24, -6, 6, 24, 48]) {
    const probe = Date.parse(utc) + hours * 3600000;
    const offsetAtProbe =
      Date.parse(`${localDateTime(new Date(probe), settings.timezone)}Z`) -
      probe;
    const alternative = Date.parse(`${wall}Z`) - offsetAtProbe;
    if (
      alternative !== Date.parse(utc) &&
      localDateTime(new Date(alternative), settings.timezone) === wall
    )
      throw new Error(
        'This local time is ambiguous; include an explicit ISO timezone offset',
      );
  }
  return new Date(
    Date.parse(utc) + Number(`0${fraction}`) * 1000,
  ).toISOString();
}

export function validateImportRow(
  entity: CustomEntity,
  source: CsvRow,
  headers: string[],
  mapping: Record<string, string>,
  columns: ImportColumn[],
  settings: WorkspaceFormat,
): CheckedRow {
  const data: Record<string, unknown> = {},
    customFields: Record<string, unknown> = {},
    errors: string[] = [];
  for (const column of columns) {
    const label = column.label || column.key;
    const header = mapping[column.key];
    const raw = header
      ? source.values[headers.indexOf(header)]?.trim() || ''
      : '';
    let value: unknown = raw || column.field?.defaultValue;
    if (value === undefined || value === null || value === '') {
      if (column.required)
        errors.push(
          `${label} is required${!header ? ' (map a column or configure a default)' : ''}`,
        );
      continue;
    }
    try {
      if (column.type === 'number') {
        if (
          typeof value !== 'number' &&
          !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(String(value))
        )
          throw new Error('must be a number');
        value = Number(value);
        if (
          !Number.isFinite(value as number) ||
          (column.min !== undefined && (value as number) < column.min) ||
          (column.max !== undefined && (value as number) > column.max)
        )
          throw new Error(
            `must be a finite number${column.min !== undefined ? ` ≥ ${column.min}` : ''}${column.max !== undefined ? ` and ≤ ${column.max}` : ''}`,
          );
      } else if (column.type === 'checkbox') {
        if (
          !['true', 'false', 'yes', 'no', '1', '0'].includes(
            String(value).toLowerCase(),
          )
        )
          throw new Error('must be true/false, yes/no or 1/0');
        value = ['true', 'yes', '1'].includes(String(value).toLowerCase());
      } else if (column.type === 'date')
        value = importDate(String(value), settings, !!column.field);
      else if (column.type === 'multi_select') {
        value = Array.isArray(value)
          ? value
          : String(value).startsWith('[')
            ? JSON.parse(String(value))
            : String(value)
                .split(';')
                .map((item) => item.trim())
                .filter(Boolean);
        if (
          !Array.isArray(value) ||
          value.length > 50 ||
          value.some(
            (item) =>
              typeof item !== 'string' || !column.options?.includes(item),
          )
        )
          throw new Error(
            'must contain configured options separated by semicolons, or a JSON array',
          );
      } else if (
        column.type === 'dropdown' &&
        !column.options?.includes(String(value))
      )
        throw new Error('must be one of the configured options');
      else if (
        column.type === 'email' &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))
      )
        throw new Error('must be a valid email');
      else if (column.type === 'id' && !/^[a-f\d]{24}$/i.test(String(value)))
        throw new Error('must be a 24 character record ID');
      if (
        column.field?.type === 'text' &&
        (typeof value !== 'string' || value.length > 2000)
      )
        throw new Error('must be text with at most 2000 characters');
      if (column.field) customFields[column.field.key] = value;
      else data[column.key] = value;
    } catch (reason) {
      errors.push(
        `${label}: ${reason instanceof Error ? reason.message : 'invalid value'}`,
      );
    }
  }
  if (['leads', 'customers'].includes(entity) && !data.email && !data.phone)
    errors.push('email or phone is required');
  if (Object.keys(customFields).length) data.customFields = customFields;
  return { row: source.row, data, errors };
}

/** A retry submits only definitely-unsaved rows from this batch. */
export async function runCsvImport(
  rows: CheckedRow[],
  batch: ImportBatch,
  send: (data: Record<string, unknown>) => Promise<unknown>,
  progress: () => void,
  errorMessage: (reason: unknown) => string,
  canContinue = () => true,
): Promise<ImportError[] | null> {
  if (batch.running) return null;
  batch.running = true;
  const errors: ImportError[] = [];
  try {
    for (const item of rows) {
      const previous = batch.states.get(item.row);
      if (previous?.status === 'success') continue;
      if (previous?.status === 'unknown') {
        errors.push({
          row: item.row,
          message:
            previous.message ||
            'Check whether this record was saved before retrying',
          uncertain: true,
        });
        continue;
      }
      if (item.errors.length) {
        errors.push({ row: item.row, message: item.errors.join('; ') });
        continue;
      }
      if (!canContinue()) {
        errors.push({
          row: item.row,
          message: 'Company changed; import stopped before sending this row',
        });
        break;
      }
      try {
        await send(item.data);
        batch.states.set(item.row, { status: 'success' });
      } catch (reason) {
        const status = (reason as { response?: { status?: number } })?.response
          ?.status;
        const uncertain = !status || status === 408 || status >= 500;
        const message = uncertain
          ? `${errorMessage(reason)}. Save outcome unknown; check existing records before retrying this row.`
          : errorMessage(reason);
        errors.push({ row: item.row, message, uncertain });
        if (uncertain)
          batch.states.set(item.row, { status: 'unknown', message });
        progress();
        if (uncertain || status === 401 || status === 403 || status === 429)
          break;
        continue;
      }
      progress();
    }
    return errors;
  } finally {
    batch.running = false;
  }
}
