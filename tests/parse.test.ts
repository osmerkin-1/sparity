import test from 'node:test';
import assert from 'node:assert/strict';

import { filterByEvent, parseLine, parseStream, summarizeEvents } from '../src/parse.ts';

test('parseLine keeps core fields and folds extras into data', () => {
  const line = JSON.stringify({ event: 'delta', id: 'r1', text: 'tok' });
  const parsed = parseLine(line, 1);
  assert.equal(parsed.issue, null);
  assert.deepEqual(parsed.record, {
    event: 'delta',
    id: 'r1',
    data: { text: 'tok' },
  });
});

test('parseLine accepts an explicit data object', () => {
  const line = JSON.stringify({
    event: 'run.start',
    ts: '2025-01-01T00:00:00Z',
    data: { ok: true },
  });
  const parsed = parseLine(line, 2);
  assert.equal(parsed.issue, null);
  assert.deepEqual(parsed.record, {
    event: 'run.start',
    ts: '2025-01-01T00:00:00Z',
    data: { ok: true },
  });
});

test('parseLine rejects missing event names', () => {
  const parsed = parseLine(JSON.stringify({ id: 'r1' }), 3);
  assert.equal(parsed.record, null);
  assert.equal(parsed.issue?.line, 3);
  assert.match(parsed.issue?.message ?? '', /event/);
});

test('parseLine reports invalid json', () => {
  const parsed = parseLine('{', 4);
  assert.equal(parsed.record, null);
  assert.equal(parsed.issue?.line, 4);
  assert.match(parsed.issue?.message ?? '', /invalid json/);
});

test('parseStream skips blanks and numbers issues', () => {
  const input = [
    JSON.stringify({ event: 'a' }),
    '',
    '{',
    JSON.stringify({ event: 'b' }),
  ].join('\n');
  const result = parseStream(input);
  assert.equal(result.records.length, 2);
  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].line, 3);
});

test('filterByEvent matches exact event names', () => {
  const records = [
    { event: 'delta' },
    { event: 'delta.start' },
    { event: 'delta' },
  ];
  assert.deepEqual(filterByEvent(records, 'delta'), [
    { event: 'delta' },
    { event: 'delta' },
  ]);
});

test('summarizeEvents sorts by count then name', () => {
  const records = [
    { event: 'b' },
    { event: 'a' },
    { event: 'b' },
    { event: 'c' },
  ];
  assert.deepEqual(summarizeEvents(records), [
    ['b', 2],
    ['a', 1],
    ['c', 1],
  ]);
});
