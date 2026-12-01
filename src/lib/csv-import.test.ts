import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  autoImportMapping,
  importColumns,
  importDate,
  parseImportCsv,
  readImportCsv,
  runCsvImport,
  validateImportRow,
  type ImportBatch,
} from './csv-import';
import type {
  WorkspaceCustomization,
  CustomField,
  CustomEntity,
} from '../types/customization';
import { DEFAULT_FORMAT } from './workspace-format';

const config = (fields: CustomField[] = []): WorkspaceCustomization => ({
  businessType: 'general',
  labels: {
    leads: 'Leads',
    customers: 'Customers',
    contacts: 'Contacts',
    deals: 'Deals',
  },
  fields: { leads: fields, customers: fields, contacts: fields, deals: fields },
  leadStatuses: [{ key: 'NEW', label: 'New', outcome: 'open' }],
  dealStages: [{ key: 'NEW', label: 'New', outcome: 'open' }],
  hiddenModules: [],
});
const field = (
  key: string,
  type: CustomField['type'],
  extra: Partial<CustomField> = {},
): CustomField => ({
  key,
  label: key,
  type,
  visible: true,
  required: false,
  searchable: true,
  order: 0,
  ...extra,
});
const batch = (): ImportBatch => ({ running: false, states: new Map() });
const row = (row: number) => ({
  row,
  data: { name: `Row ${row}` },
  errors: [],
});

test('parses BOM, commas, escaped quotes, CRLF and multiline values', () => {
  const parsed = parseImportCsv(
    '\uFEFFName,Notes\r\n"Client, A","Line 1\r\nLine ""2"""\r\n\r\nNext,Done',
  );
  assert.deepEqual(parsed.headers, ['Name', 'Notes']);
  assert.deepEqual(parsed.rows, [
    { row: 2, values: ['Client, A', 'Line 1\r\nLine "2"'] },
    { row: 5, values: ['Next', 'Done'] },
  ]);
});
for (const [source, message] of [
  ['Name\n"unclosed', /Unclosed/],
  ['Name\nfoo"bar', /Unexpected quote/],
  ['Name\n"foo"bar', /after closing quote/],
  ['Name,Email\nOne', /expected 2/],
  ['Name\nOne,Extra', /expected 1/],
  ['Name, name\nOne,Two', /unique/],
  ['Name,\nOne,Two', /present/],
  ['Name\n', /at least one/],
  ['Name\nBad\0value', /UTF-8/],
] as const)
  test(`rejects malformed CSV ${JSON.stringify(source)}`, () =>
    assert.throws(() => parseImportCsv(source), message));
test('accepts exactly 250 rows and rejects larger files', () => {
  const source = [
    'Name',
    ...Array.from({ length: 250 }, (_, i) => `Row ${i}`),
  ].join('\n');
  assert.equal(parseImportCsv(source).rows.length, 250);
  assert.throws(() => parseImportCsv(`${source}\nExtra`), /250/);
  assert.throws(() => parseImportCsv('A'.repeat(5 * 1024 * 1024 + 1)), /5 MB/);
});
test('automaps core keys, custom keys and labels, leaving ambiguous labels unmapped', () => {
  const columns = importColumns(
    'customers',
    config([
      field('score', 'number', { label: 'Rating' }),
      field('hidden', 'text', { visible: false }),
    ]),
  );
  assert.equal(
    autoImportMapping(['Name', 'Phone', 'Rating'], columns)[
      'customFields.score'
    ],
    'Rating',
  );
  assert.equal(
    autoImportMapping(['Name', 'Phone', 'customFields.score'], columns)[
      'customFields.score'
    ],
    'customFields.score',
  );
  assert.equal(
    autoImportMapping(['Rating', 'Score'], columns)['customFields.score'],
    '',
  );
  assert.equal(
    autoImportMapping(['hidden'], columns)['customFields.hidden'],
    undefined,
  );
});
test('converts every custom type and applies defaults including false and zero', () => {
  const fields = [
    field('text', 'text'),
    field('number', 'number'),
    field('date', 'date'),
    field('choice', 'dropdown', { options: ['Red', 'Blue'] }),
    field('many', 'multi_select', { options: ['Red', 'Blue'] }),
    field('check', 'checkbox'),
    field('zero', 'number', { defaultValue: 0, required: true }),
    field('off', 'checkbox', { defaultValue: false, required: true }),
  ];
  const columns = importColumns('customers', config(fields));
  const headers = [
    'name',
    'phone',
    'text',
    'number',
    'date',
    'choice',
    'many',
    'check',
  ];
  const checked = validateImportRow(
    'customers',
    {
      row: 2,
      values: [
        'Client',
        '1234567890',
        'Text',
        '2.5',
        '2026-10-08',
        'Blue',
        'Red; Blue',
        'no',
      ],
    },
    headers,
    autoImportMapping(headers, columns),
    columns,
    DEFAULT_FORMAT,
  );
  assert.deepEqual(checked.errors, []);
  assert.deepEqual(checked.data.customFields, {
    text: 'Text',
    number: 2.5,
    date: '2026-10-08',
    choice: 'Blue',
    many: ['Red', 'Blue'],
    check: false,
    zero: 0,
    off: false,
  });
});
for (const [type, value, options] of [
  ['number', 'NaN', undefined],
  ['number', '0x10', undefined],
  ['number', '1e999', undefined],
  ['date', '2026-02-30', undefined],
  ['dropdown', 'Other', ['One']],
  ['multi_select', 'One; Other', ['One']],
  ['multi_select', '[1]', ['One']],
  ['checkbox', 'maybe', undefined],
  ['text', 'x'.repeat(2001), undefined],
] as const)
  test(`validates custom ${type} fields`, () => {
    const columns = importColumns(
      'customers',
      config([
        field('extra', type, { options: options ? [...options] : undefined }),
      ]),
    );
    const headers = ['name', 'phone', 'extra'];
    const checked = validateImportRow(
      'customers',
      { row: 2, values: ['Client', '1234567890', value] },
      headers,
      autoImportMapping(headers, columns),
      columns,
      DEFAULT_FORMAT,
    );
    assert.equal(checked.errors.length, 1);
  });
test('requires configured required fields but allows defaults on hidden fields', () => {
  const fields = [
    field('required', 'text', { required: true }),
    field('hidden', 'checkbox', {
      visible: false,
      required: true,
      defaultValue: false,
    }),
  ];
  const columns = importColumns('customers', config(fields));
  const headers = ['name', 'phone'];
  const checked = validateImportRow(
    'customers',
    { row: 2, values: ['Client', '1234567890'] },
    headers,
    autoImportMapping(headers, columns),
    columns,
    DEFAULT_FORMAT,
  );
  assert.match(checked.errors[0], /required/);
  assert.deepEqual(checked.data.customFields, { hidden: false });
});
for (const entity of ['leads', 'customers'] as const)
  test(`${entity} accepts phone-only records`, () => {
    const columns = importColumns(entity, config());
    const headers = ['name', 'phone'];
    assert.deepEqual(
      validateImportRow(
        entity,
        { row: 2, values: ['Client', '1234567890'] },
        headers,
        autoImportMapping(headers, columns),
        columns,
        DEFAULT_FORMAT,
      ).errors,
      [],
    );
  });
test('reports invalid email, record IDs, numbers, stage and missing contacts/deal relationships', () => {
  for (const entity of ['contacts', 'deals'] as CustomEntity[]) {
    const columns = importColumns(entity, config());
    const headers = [
      'firstName',
      'email',
      'title',
      'customerId',
      'value',
      'probability',
      'stage',
    ];
    const checked = validateImportRow(
      entity,
      {
        row: 2,
        values: ['Client', 'invalid', 'Deal', 'bad-id', '-1', '101', 'INVALID'],
      },
      headers,
      autoImportMapping(headers, columns),
      columns,
      DEFAULT_FORMAT,
    );
    assert(checked.errors.length >= 2);
  }
});
test('interprets dates in the company timezone and configured calendar format', () => {
  const settings = {
    ...DEFAULT_FORMAT,
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
  };
  assert.equal(
    importDate('2026-10-08T10:30', settings),
    '2026-10-08T05:00:00.000Z',
  );
  assert.equal(
    importDate('08/10/2026 10:30:45.125', settings),
    '2026-10-08T05:00:45.125Z',
  );
  assert.equal(importDate('2026-10-08', settings), '2026-10-07T18:30:00.000Z');
  assert.equal(importDate('08/10/2026', settings, true), '2026-10-08');
  assert.equal(
    importDate('2026-10-08T10:30:00+02:00', settings),
    '2026-10-08T08:30:00.000Z',
  );
  assert.equal(importDate('10/08/2026', DEFAULT_FORMAT, true), '2026-10-08');
});
for (const value of [
  '2026-02-30',
  '2026-10-08T25:00',
  '2026-10-08T10:99',
  'October 8, 2026',
  '2026-13-01',
  '2026-10-08T10:00+99:00',
])
  test(`rejects invalid or non-explicit date ${value}`, () =>
    assert.throws(() => importDate(value, DEFAULT_FORMAT)));
test('rejects DST gaps and folds; explicit offsets resolve folds', () => {
  const settings = { ...DEFAULT_FORMAT, timezone: 'America/New_York' };
  assert.throws(
    () => importDate('2026-03-08T02:30', settings),
    /does not exist/,
  );
  assert.throws(() => importDate('2026-11-01T01:30', settings), /ambiguous/);
  assert.equal(
    importDate('2026-11-01T01:30:00-04:00', settings),
    '2026-11-01T05:30:00.000Z',
  );
});
test('deal close dates and custom dates use different calendar semantics', () => {
  const columns = importColumns('deals', config([field('calendar', 'date')]));
  const headers = ['title', 'customerId', 'expectedCloseDate', 'calendar'];
  const checked = validateImportRow(
    'deals',
    { row: 2, values: ['Deal', 'a'.repeat(24), '2026-10-08', '2026-10-08'] },
    headers,
    autoImportMapping(headers, columns),
    columns,
    { ...DEFAULT_FORMAT, timezone: 'Asia/Kolkata' },
  );
  assert.deepEqual(checked.errors, []);
  assert.equal(checked.data.expectedCloseDate, '2026-10-07T18:30:00.000Z');
  assert.deepEqual(checked.data.customFields, { calendar: '2026-10-08' });
});
test('retry sends only rejected/remaining rows, preserving confirmed successes', async () => {
  const state = batch(),
    calls: string[] = [];
  let reject = true;
  const send = async (data: Record<string, unknown>) => {
    calls.push(String(data.name));
    if (data.name === 'Row 3' && reject) throw { response: { status: 400 } };
  };
  const errors = await runCsvImport(
    [row(2), row(3), row(4)],
    state,
    send,
    () => {},
    () => 'Validation failed',
  );
  assert.equal(errors?.length, 1);
  reject = false;
  await runCsvImport(
    [row(2), row(3), row(4)],
    state,
    send,
    () => {},
    () => 'failed',
  );
  assert.deepEqual(calls, ['Row 2', 'Row 3', 'Row 4', 'Row 3']);
  assert.equal(state.states.size, 3);
});
for (const status of [undefined, 408, 500, 503])
  test(`does not auto-retry uncertain outcome ${status}`, async () => {
    const state = batch();
    let sends = 0;
    const send = async () => {
      sends++;
      throw { response: { status } };
    };
    const first = await runCsvImport(
      [row(2), row(3)],
      state,
      send,
      () => {},
      () => 'Disconnected',
    );
    assert.equal(first?.[0].uncertain, true);
    assert.equal(sends, 1);
    await runCsvImport(
      [row(2)],
      state,
      send,
      () => {},
      () => 'Disconnected',
    );
    assert.equal(sends, 1);
    // Explicitly confirming absence releases only this row, as the UI does.
    state.states.delete(2);
    await runCsvImport(
      [row(2)],
      state,
      send,
      () => {},
      () => 'Disconnected',
    );
    assert.equal(sends, 2);
  });
for (const status of [401, 403, 429])
  test(`stops a batch on ${status} without flagging the row as saved`, async () => {
    const state = batch();
    let sends = 0;
    await runCsvImport(
      [row(2), row(3)],
      state,
      async () => {
        sends++;
        throw { response: { status } };
      },
      () => {},
      () => 'Rejected',
    );
    assert.equal(sends, 1);
    assert.equal(state.states.size, 0);
  });
test('invalid rows are reported without a POST and the source line is retained', async () => {
  let sends = 0;
  const result = await runCsvImport(
    [{ row: 8, data: {}, errors: ['Phone required'] }],
    batch(),
    async () => {
      sends++;
    },
    () => {},
    () => 'failed',
  );
  assert.equal(sends, 0);
  assert.deepEqual(result, [{ row: 8, message: 'Phone required' }]);
});
test('simultaneous import clicks cannot submit a batch twice', async () => {
  const state = batch();
  let sends = 0,
    release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  const send = async () => {
    sends++;
    await blocked;
  };
  const first = runCsvImport(
    [row(2)],
    state,
    send,
    () => {},
    () => 'failed',
  );
  assert.equal(
    await runCsvImport(
      [row(2)],
      state,
      send,
      () => {},
      () => 'failed',
    ),
    null,
  );
  release();
  await first;
  assert.equal(sends, 1);
  assert.equal(state.running, false);
});
test('company switching stops further posts', async () => {
  let sameCompany = true,
    sends = 0;
  const result = await runCsvImport(
    [row(2), row(3)],
    batch(),
    async () => {
      sends++;
      sameCompany = false;
    },
    () => {},
    () => 'failed',
    () => sameCompany,
  );
  assert.equal(sends, 1);
  assert.match(result?.[0].message || '', /Company changed/);
});

test('reads valid UTF-8 without replacing characters', async () => {
  assert.equal(
    (await readImportCsv(new Blob(['Name\nÉlodie']))).rows[0].values[0],
    'Élodie',
  );
});
test('rejects invalid UTF-8 before parsing', async () => {
  await assert.rejects(
    readImportCsv(new Blob([new Uint8Array([0xff, 0xfe, 65, 0])])),
    /valid UTF-8/,
  );
});
test('rejects oversized file before reading it', async () => {
  let reads = 0;
  await assert.rejects(
    readImportCsv({
      size: 5 * 1024 * 1024 + 1,
      arrayBuffer: async () => {
        reads++;
        return new ArrayBuffer(0);
      },
    }),
    /5 MB/,
  );
  assert.equal(reads, 0);
});
