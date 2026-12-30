import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { trimStackTrace } from '../core';
import type { OutputFormat, TrimOptions } from '../core';

export const CLI_VERSION = '0.1.0';

const HELP_TEXT = `strim v${CLI_VERSION} — Java / Spring Boot stack trace noise collapser

Usage:
  pbpaste | strim [options] | pbcopy
  strim <file> [options]

Options:
  -p, --package <prefix>      App package prefix to keep (repeatable or comma-separated)
  -r, --root-first            Show deepest Caused by root cause first
  -B, --no-boundaries         Also collapse critical @Transactional / Security frames
  -f, --format <fmt>          Output format: plain | markdown | slack | jira (default: plain)
  -m, --mask-secrets          Redact JWTs, Bearer tokens, JDBC passwords, and API keys
      --strip-jars            Strip Logback/Log4j trailing jar metadata (~[jar:ver])
      --min-collapse <n>      Minimum consecutive framework frames to collapse (default: 2)
      --no-hints              Omit top hidden package names from collapsed summaries
      --no-unescape           Disable automatic JSON/\\n stack trace unescaping
  -s, --stats                 Print savings & detected packages to stderr
  -v, --version               Print version and exit
  -h, --help                  Print this help message

Examples:
  pbpaste | strim --root-first --format markdown | pbcopy
  strim server.log -p com.acme -m -s
`;

const VALID_FORMATS = new Set<OutputFormat>(['plain', 'markdown', 'slack', 'jira']);

export interface CliIO {
  stdin: () => Promise<string>;
  readFile: (path: string) => Promise<string>;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  isTTY: boolean;
}

interface ParsedArgs {
  help: boolean;
  version: boolean;
  stats: boolean;
  file?: string;
  options: TrimOptions;
  error?: string;
}

function parseArgs(argv: string[]): ParsedArgs {
  const options: TrimOptions = {
    appPackages: [],
    rootCauseFirst: false,
    keepCriticalBoundaries: true,
    format: 'plain',
    maskSecrets: false,
    stripJarInfo: false,
    minCollapse: 2,
    includePackageHints: true,
    autoUnescape: true,
  };

  let help = false;
  let version = false;
  let stats = false;
  let file: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '--') {
      if (i + 1 < argv.length && !file) {
        file = argv[i + 1];
      }
      break;
    }

    switch (arg) {
      case '-h':
      case '--help':
        help = true;
        break;
      case '-v':
      case '--version':
        version = true;
        break;
      case '-r':
      case '--root-first':
        options.rootCauseFirst = true;
        break;
      case '-B':
      case '--no-boundaries':
        options.keepCriticalBoundaries = false;
        break;
      case '-m':
      case '--mask-secrets':
        options.maskSecrets = true;
        break;
      case '--strip-jars':
        options.stripJarInfo = true;
        break;
      case '--no-hints':
        options.includePackageHints = false;
        break;
      case '--no-unescape':
        options.autoUnescape = false;
        break;
      case '-s':
      case '--stats':
        stats = true;
        break;
      case '-p':
      case '--package': {
        const value = argv[++i];
        if (!value) {
          return { help, version, stats, file, options, error: `Missing value for ${arg}` };
        }
        options.appPackages!.push(value);
        break;
      }
      case '-f':
      case '--format': {
        const value = argv[++i] as OutputFormat | undefined;
        if (!value || !VALID_FORMATS.has(value)) {
          return {
            help,
            version,
            stats,
            file,
            options,
            error: `Invalid format "${value ?? ''}". Expected: plain, markdown, slack, or jira.`,
          };
        }
        options.format = value;
        break;
      }
      case '--min-collapse': {
        const raw = argv[++i];
        const n = raw ? Number.parseInt(raw, 10) : Number.NaN;
        if (!Number.isInteger(n) || n < 1) {
          return {
            help,
            version,
            stats,
            file,
            options,
            error: `Invalid value for --min-collapse: "${raw ?? ''}". Expected an integer >= 1.`,
          };
        }
        options.minCollapse = n;
        break;
      }
      default:
        if (arg.startsWith('--package=')) {
          options.appPackages!.push(arg.slice('--package='.length));
        } else if (arg.startsWith('--format=')) {
          const value = arg.slice('--format='.length) as OutputFormat;
          if (!VALID_FORMATS.has(value)) {
            return {
              help,
              version,
              stats,
              file,
              options,
              error: `Invalid format "${value}". Expected: plain, markdown, slack, or jira.`,
            };
          }
          options.format = value;
        } else if (arg.startsWith('--min-collapse=')) {
          const raw = arg.slice('--min-collapse='.length);
          const n = Number.parseInt(raw, 10);
          if (!Number.isInteger(n) || n < 1) {
            return {
              help,
              version,
              stats,
              file,
              options,
              error: `Invalid value for --min-collapse: "${raw}". Expected an integer >= 1.`,
            };
          }
          options.minCollapse = n;
        } else if (arg.startsWith('-') && arg !== '-') {
          return { help, version, stats, file, options, error: `Unknown option: ${arg}` };
        } else if (!file) {
          file = arg;
        } else {
          return {
            help,
            version,
            stats,
            file,
            options,
            error: `Unexpected extra argument: ${arg}`,
          };
        }
    }
  }

  return { help, version, stats, file, options };
}

async function readStdinStream(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function runCli(argv: string[], customIO?: CliIO): Promise<number> {
  const io: CliIO = customIO ?? {
    stdin: readStdinStream,
    readFile: (path) => readFile(path, 'utf8'),
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
    isTTY: Boolean(process.stdin.isTTY),
  };

  const parsed = parseArgs(argv);

  if (parsed.error) {
    io.stderr(`strim: ${parsed.error}\nTry 'strim --help' for usage information.\n`);
    return 1;
  }

  if (parsed.help) {
    io.stdout(HELP_TEXT);
    return 0;
  }

  if (parsed.version) {
    io.stdout(`${CLI_VERSION}\n`);
    return 0;
  }

  let input: string;
  if (parsed.file && parsed.file !== '-') {
    try {
      input = await io.readFile(parsed.file);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      io.stderr(`strim: failed to read "${parsed.file}": ${msg}\n`);
      return 1;
    }
  } else if (io.isTTY) {
    io.stdout(HELP_TEXT);
    return 0;
  } else {
    input = await io.stdin();
  }

  const result = trimStackTrace(input, parsed.options);

  if (result.output.length > 0) {
    io.stdout(result.output.endsWith('\n') ? result.output : `${result.output}\n`);
  }

  if (result.secrets.length > 0 && !parsed.options.maskSecrets) {
    const noun = result.secrets.length === 1 ? 'secret' : 'secrets';
    io.stderr(
      `strim: warning: detected ${result.secrets.length} potential ${noun} (re-run with --mask-secrets to redact)\n`,
    );
  }

  if (parsed.stats) {
    const { stats, effectivePackages } = result;
    const pkgs = effectivePackages.length > 0 ? effectivePackages.join(', ') : 'none';
    io.stderr(
      `strim: ${stats.originalLines} → ${stats.trimmedLines} lines (-${stats.lineSavingsPct}%) | ` +
        `~${stats.originalTokens} → ~${stats.trimmedTokens} tokens (-${stats.tokenSavingsPct}%) | ` +
        `${stats.hiddenFrames} hidden frames | packages: ${pkgs}\n`,
    );
  }

  return 0;
}

function safeRealpath(filePath: string): string {
  try {
    return realpathSync(filePath);
  } catch {
    return resolve(filePath);
  }
}

export function isSameEntryFile(
  moduleUrl: string,
  argv1: string | undefined,
): boolean {
  if (!argv1) return false;
  try {
    const a = safeRealpath(fileURLToPath(moduleUrl));
    const b = safeRealpath(argv1);
    return process.platform === 'win32'
      ? a.toLowerCase() === b.toLowerCase()
      : a === b;
  } catch {
    return false;
  }
}

function isExecutedDirectly(): boolean {
  return isSameEntryFile(import.meta.url, process.argv[1]);
}

if (isExecutedDirectly()) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      process.stderr.write(`strim: unexpected error: ${err instanceof Error ? err.message : String(err)}\n`);
      process.exitCode = 1;
    });
}
