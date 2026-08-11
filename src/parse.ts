export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface EventRecord {
  event: string;
  id?: string;
  ts?: string;
  data?: Record<string, JsonValue>;
}

export interface ParseIssue {
  line: number;
  message: string;
  raw: string;
}

export interface ParseResult {
  records: EventRecord[];
  issues: ParseIssue[];
}

const EVENT_NAME = /^[A-Za-z0-9_.:-]+$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function issue(line: number, message: string, raw: string): ParseIssue {
  return { line, message, raw };
}

export function parseLine(
  raw: string,
  line: number,
): { record: EventRecord | null; issue: ParseIssue | null } {
  const text = raw.trim();
  if (text.length === 0) {
    return { record: null, issue: null };
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return {
      record: null,
      issue: issue(line, `invalid json: ${(error as Error).message}`, raw),
    };
  }

  if (!isObject(value)) {
    return { record: null, issue: issue(line, 'expected a JSON object', raw) };
  }

  const event = value.event;
  if (typeof event !== 'string' || !EVENT_NAME.test(event)) {
    return { record: null, issue: issue(line, 'event must be a simple string', raw) };
  }

  const id = value.id;
  if (id !== undefined && typeof id !== 'string') {
    return { record: null, issue: issue(line, 'id must be a string', raw) };
  }

  const ts = value.ts;
  if (ts !== undefined && typeof ts !== 'string') {
    return { record: null, issue: issue(line, 'ts must be a string', raw) };
  }

  const record: EventRecord = { event };
  if (id !== undefined) record.id = id;
  if (ts !== undefined) record.ts = ts;

  if (value.data !== undefined) {
    if (!isObject(value.data)) {
      return { record: null, issue: issue(line, 'data must be an object', raw) };
    }
    record.data = value.data as Record<string, JsonValue>;
  } else {
    const rest: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (key !== 'event' && key !== 'id' && key !== 'ts') {
        rest[key] = item;
      }
    }
    if (Object.keys(rest).length > 0) {
      record.data = rest as Record<string, JsonValue>;
    }
  }

  return { record, issue: null };
}

export function parseStream(input: string): ParseResult {
  const records: EventRecord[] = [];
  const issues: ParseIssue[] = [];
  const lines = input.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const parsed = parseLine(lines[index], index + 1);
    if (parsed.record !== null) records.push(parsed.record);
    if (parsed.issue !== null) issues.push(parsed.issue);
  }

  return { records, issues };
}

export function filterByEvent(records: EventRecord[], event: string): EventRecord[] {
  return records.filter((record) => record.event === event);
}

export function summarizeEvents(records: EventRecord[]): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const record of records) {
    counts.set(record.event, (counts.get(record.event) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
