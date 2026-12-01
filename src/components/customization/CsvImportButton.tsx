'use client';

import { type ChangeEvent, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Dialog from '@/components/ui/Dialog';
import Button from '@/components/ui/Button';
import api, { getApiError } from '@/lib/api';
import { usePublicSettings } from '@/hooks/useSettings';
import { useAuthStore } from '@/stores/authStore';
import { useTenantStore } from '@/stores/tenantStore';
import { DEFAULT_FORMAT } from '@/lib/workspace-format';
import {
  autoImportMapping,
  importColumns,
  readImportCsv,
  runCsvImport,
  validateImportRow,
  type CsvRow,
  type ImportBatch,
  type ImportError,
} from '@/lib/csv-import';
import type { CustomEntity } from '@/types/customization';
import { Upload, X } from 'lucide-react';

type Props = { entity: CustomEntity; label: string };
export default function CsvImportButton(props: Props) {
  const tenantId = useAuthStore((state) => state.user?.tenantId);
  // Switching companies starts a fresh UI session; an old batch stops before its next request.
  return (
    <CsvImportSession key={tenantId || 'none'} {...props} tenantId={tenantId} />
  );
}
function CsvImportSession({
  entity,
  label,
  tenantId,
}: Props & { tenantId?: string }) {
  const queryClient = useQueryClient();
  const settingsQuery = usePublicSettings();
  const config = settingsQuery.data?.customization;
  const columns = useMemo(
    () => (config ? importColumns(entity, config) : []),
    [config, entity],
  );
  const settings = useMemo(
    () => ({
      currency: settingsQuery.data?.currency || DEFAULT_FORMAT.currency,
      timezone: settingsQuery.data?.timezone || DEFAULT_FORMAT.timezone,
      dateFormat: settingsQuery.data?.dateFormat || DEFAULT_FORMAT.dateFormat,
    }),
    [
      settingsQuery.data?.currency,
      settingsQuery.data?.timezone,
      settingsQuery.data?.dateFormat,
    ],
  );
  const [open, setOpen] = useState(false);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const fileLoading = useRef(false);
  const [report, setReport] = useState<ImportError[]>([]);
  const [states, setStates] = useState<ImportBatch['states']>(() => new Map());
  const batch = useRef<ImportBatch>({ running: false, states: new Map() });
  const checked = useMemo(
    () =>
      rows.map((row) =>
        validateImportRow(entity, row, headers, mapping, columns, settings),
      ),
    [rows, headers, mapping, columns, entity, settings],
  );
  const completed = [...states.values()].filter(
    (state) => state.status === 'success',
  ).length;
  const unknown = [...states.values()].filter(
    (state) => state.status === 'unknown',
  ).length;
  const remaining = rows.length - completed - unknown;
  const progress = () => setStates(new Map(batch.current.states));
  const locked = busy || loadingFile;

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    if (batch.current.running || fileLoading.current) return;
    const file = event.target.files?.[0];
    // Clear the old batch even when the replacement file is invalid.
    setHeaders([]);
    setRows([]);
    setMapping({});
    setError('');
    setReport([]);
    batch.current = { running: false, states: new Map() };
    setStates(new Map());
    if (!file) return;
    fileLoading.current = true;
    setLoadingFile(true);
    try {
      const parsed = await readImportCsv(file);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(autoImportMapping(parsed.headers, columns));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Could not read this CSV file',
      );
    } finally {
      fileLoading.current = false;
      setLoadingFile(false);
    }
  };

  const runImport = async () => {
    if (batch.current.running || fileLoading.current || !config || !tenantId)
      return;
    setBusy(true);
    setError('');
    setReport([]);
    try {
      const result = await runCsvImport(
        checked,
        batch.current,
        (data) => api.post(`/${entity}`, data),
        progress,
        (reason) => getApiError(reason, 'Server rejected this row').message,
        () => {
          const selected = useTenantStore.getState().activeTenantId;
          return (
            useAuthStore.getState().user?.tenantId === tenantId &&
            (!selected || selected === tenantId)
          );
        },
      );
      if (result) setReport(result);
    } finally {
      setBusy(false);
      progress();
      // A failed request can have committed; refresh even when its outcome is unknown.
      void queryClient.invalidateQueries({
        predicate: (query) =>
          [entity, 'customers', 'dashboard', 'reports'].includes(
            String(query.queryKey[0]),
          ),
      });
    }
  };
  const retryCheckedRow = (row: number) => {
    if (batch.current.running) return;
    batch.current.states.delete(row);
    setReport((current) => current.filter((entry) => entry.row !== row));
    progress();
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!tenantId}
        onClick={() => setOpen(true)}
      >
        <Upload className="mr-2 h-4 w-4" />
        Import CSV
      </Button>
      {open && (
        <Dialog
          open
          onClose={() => !locked && setOpen(false)}
          label={`Import ${label}`}
          className="max-w-4xl"
        >
          <section className="space-y-5 p-5">
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">
                  Import {label} from CSV
                </h2>
                <p className="text-sm text-muted-foreground">
                  Map columns and review validation before importing. Maximum
                  250 records and 5 MB per file. Server validation still applies
                  to every row.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close import"
                disabled={locked}
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </header>
            {!config ? (
              <p role="status" className="text-sm text-muted-foreground">
                {settingsQuery.isPending
                  ? 'Loading company fields and date settings…'
                  : 'Company configuration is unavailable.'}
                {!settingsQuery.isPending && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => settingsQuery.refetch()}
                  >
                    Reload settings
                  </Button>
                )}
              </p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  Dates: YYYY-MM-DD or {settings.dateFormat}; local date/time
                  values use {settings.timezone}. ISO timestamps with an offset
                  keep their instant. Custom date-only fields keep their
                  calendar date. Use semicolons or a JSON array for multi-select
                  values, and true/false for checkboxes.
                </p>
                <label className="block space-y-2 text-sm font-medium">
                  CSV file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    disabled={locked}
                    onChange={loadFile}
                    className="block w-full rounded-md border border-input bg-background p-2 text-sm disabled:opacity-50"
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  Retries skip confirmed imports in this file. Selecting a file
                  again or reloading the page starts a new batch.
                </p>
              </>
            )}
            {loadingFile && (
              <p role="status" className="text-sm text-muted-foreground">
                Reading CSV…
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            {!!headers.length && !!config && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {columns
                    .filter((column) => !column.field || column.field.visible)
                    .map((column) => (
                      <label
                        key={column.key}
                        className="space-y-1 text-xs font-medium text-muted-foreground"
                      >
                        {column.label || column.key}
                        {column.required ? ' *' : ''}
                        <select
                          value={mapping[column.key] || ''}
                          onChange={(event) =>
                            setMapping({
                              ...mapping,
                              [column.key]: event.target.value,
                            })
                          }
                          disabled={locked}
                          className="h-9 w-full rounded border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="">
                            {column.field?.defaultValue !== undefined
                              ? 'Use configured default'
                              : 'Skip column'}
                          </option>
                          {headers.map((header) => (
                            <option key={header} value={header}>
                              {header}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                </div>
                <div className="max-h-60 overflow-auto rounded border border-border">
                  <table className="min-w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        <th className="p-2">CSV line</th>
                        <th className="p-2">Preview</th>
                        <th className="p-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checked.slice(0, 5).map((item) => (
                        <tr key={item.row} className="border-t border-border">
                          <td className="p-2">{item.row}</td>
                          <td className="max-w-md truncate p-2">
                            {JSON.stringify(item.data)}
                          </td>
                          <td className="p-2">
                            {states.get(item.row)?.status === 'success' ? (
                              <span className="text-success">Imported</span>
                            ) : states.get(item.row)?.status === 'unknown' ? (
                              <span className="text-warning">
                                Check save outcome
                              </span>
                            ) : item.errors.length ? (
                              <span className="text-danger">
                                {item.errors.join('; ')}
                              </span>
                            ) : (
                              <span className="text-success">Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p role="status" className="text-sm text-muted-foreground">
                  {rows.length} rows · {completed} imported · {report.length}{' '}
                  errors · {unknown} unknown outcomes
                  {rows.length > 5 ? ' · preview shows first 5' : ''}
                </p>
                {!!report.length && (
                  <div className="max-h-48 overflow-auto rounded border border-danger/20 bg-danger/5 p-3 text-xs">
                    {report.map((item) => (
                      <div key={item.row} className="space-y-1 py-1">
                        <p>
                          Line {item.row}: {item.message}
                        </p>
                        {item.uncertain && (
                          <>
                            <a
                              href={`/${entity}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline"
                            >
                              Check existing records
                            </a>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={locked}
                              onClick={() => retryCheckedRow(item.row)}
                            >
                              I checked: record was not created
                            </Button>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <footer className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={locked}
                    onClick={() => setOpen(false)}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    disabled={locked || !remaining}
                    isLoading={busy}
                    onClick={runImport}
                  >
                    {completed
                      ? 'Import remaining valid rows'
                      : 'Import valid rows'}
                  </Button>
                </footer>
              </>
            )}
          </section>
        </Dialog>
      )}
    </>
  );
}
