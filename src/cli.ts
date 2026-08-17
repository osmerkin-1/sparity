#!/usr/bin/env node
import { readFileSync } from 'node:fs';

import { filterByEvent, parseStream, summarizeEvents } from './parse.ts';

interface Options {
  file: string;
  event?: string;
  summary: boolean;
  json: boolean;
  strict: boolean;
  help: boolean;
}

function usage(): string {
  return [
    'Usage: sparity <file|-> [options]',
    '',
    'Options:',
    '  --event <name>  filter by exact event name',
    '  --summary       print event counts',
    '  --json          emit JSON instead of NDJSON',
    '  --strict        fail on malformed lines',
    '  -h, --help      show this help',
    '',
  ].join('\n');
}

function parseArgs(argv: string[]): Options {
  const options: Options = {
    file: '',
    summary: false,
    json: false,
    strict: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--summary') {
      options.summary = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--strict') {
      options.strict = true;
    } else if (arg === '--event') {
      const value = argv[index + 1];
      if (!value) throw new Error('--event requires a value');
      options.event = value;
      index += 1;
    } else if (arg.startsWith('--event=')) {
      options.event = arg.slice('--event='.length);
    } else if (arg.startsWith('-') && arg !== '-') {
      throw new Error(`unknown option: ${arg}`);
    } else if (options.file === '') {
      options.file = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }

  if (!options.help && options.file === '') {
    throw new Error('missing input file');
  }
  return options;
}

function main(argv: string[]): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n\n${usage()}`);
    return 2;
  }

  if (options.help) {
    process.stdout.write(usage());
    return 0;
  }

  let input: string;
  try {
    input = readFileSync(options.file === '-' ? 0 : options.file, 'utf8');
  } catch (error) {
    process.stderr.write(`cannot read ${options.file}: ${(error as Error).message}\n`);
    return 2;
  }

  const result = parseStream(input);
  const selected = options.event
    ? filterByEvent(result.records, options.event)
    : result.records;

  if (options.summary) {
    const summary = summarizeEvents(selected);
    if (options.json) {
      process.stdout.write(`${JSON.stringify(Object.fromEntries(summary), null, 2)}\n`);
    } else {
      for (const [event, count] of summary) {
        process.stdout.write(`${event}\t${count}\n`);
      }
    }
  } else if (options.json) {
    process.stdout.write(`${JSON.stringify(selected, null, 2)}\n`);
  } else {
    for (const record of selected) {
      process.stdout.write(`${JSON.stringify(record)}\n`);
    }
  }

  for (const problem of result.issues) {
    process.stderr.write(`line ${problem.line}: ${problem.message}\n`);
  }

  if (options.strict && result.issues.length > 0) return 2;
  return result.issues.length > 0 ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
