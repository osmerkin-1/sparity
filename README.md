# sparity

Parse newline-delimited event streams into structured records without pulling in a runtime dependency.

## Quick start

```sh
git clone https://github.com/osmerkin-1/sparity
cd sparity
node --experimental-strip-types src/cli.ts stream.log --event delta
```

Input is one JSON object per line. `sparity` keeps `event`, `id`, `ts`, and folds other keys under `data`.

## Usage

```sh
sparity <file|-> [options]
```

Read from stdin:

```sh
cat stream.log | sparity - --event delta --summary
```

## Flags

| Flag | Meaning |
| --- | --- |
| `--event <name>` | Only emit records whose event matches exactly. |
| `--summary` | Print event counts instead of records. |
| `--json` | Print a JSON array (or object for summary). |
| `--strict` | Exit 2 if any line cannot be parsed. |
| `-h`, `--help` | Print usage. |

## Sample

`stream.log`:

```json
{"event":"run.start","id":"r1","ts":"2025-01-01T00:00:00Z"}
{"event":"delta","id":"r1","text":"tok"}
{"event":"run.end","id":"r1","status":"ok"}
```

```sh
node --experimental-strip-types src/cli.ts stream.log --event delta
```

```json
{"event":"delta","id":"r1","data":{"text":"tok"}}
```

Summary output is tab-separated: `event<TAB>count`.

## Exit codes

- `0` success
- `1` parsed records emitted, but some lines failed
- `2` usage error, unreadable input, or strict-mode parse failure

## Tests

```sh
npm test
```

The parser uses only Node built-ins. `src/parse.ts` is pure; `src/cli.ts` handles files, stdin, and output formatting.
