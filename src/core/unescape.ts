export interface UnescapeResult {
  text: string;
  unescaped: boolean;
}

const ESCAPED_TRACE_RE = /\\n(?:\\t|[ \t]*at\s|Caused by:|Suppressed:)/;
const JSON_TRACE_FIELDS = [
  'stack_trace',
  'stackTrace',
  'exception',
  'trace',
  'error',
] as const;

function hasEscapedStackTrace(input: string): boolean {
  if (!input.includes('\\n')) return false;
  if (!ESCAPED_TRACE_RE.test(input)) return false;

  const escapedNewlines = (input.match(/\\n/g) ?? []).length;
  const realNewlines = (input.match(/\n/g) ?? []).length;
  return escapedNewlines >= 2 && escapedNewlines > realNewlines;
}

function unescapeLiteral(raw: string): string {
  return raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"');
}

function extractFromJsonObject(obj: Record<string, unknown>): string | undefined {
  let traceField: string | undefined;

  for (const key of JSON_TRACE_FIELDS) {
    const val = obj[key];
    if (typeof val === 'string' && /\bat\s+/.test(val) && val.includes('\n')) {
      traceField = val;
      break;
    }
  }

  if (!traceField) {
    for (const val of Object.values(obj)) {
      if (typeof val === 'string' && (val.includes('\nat ') || val.includes('\n\tat '))) {
        traceField = val;
        break;
      }
    }
  }

  if (!traceField) return undefined;

  const parts: string[] = [];
  const headerBits: string[] = [];
  for (const key of ['timestamp', '@timestamp', 'time', 'level', 'severity']) {
    const v = obj[key];
    if (typeof v === 'string' && v.trim()) {
      headerBits.push(v.trim());
    }
  }
  const msg = obj['message'] ?? obj['msg'];
  if (typeof msg === 'string' && msg.trim()) {
    headerBits.push(msg.trim());
  }
  if (headerBits.length > 0) {
    parts.push(headerBits.join(' '));
  }
  parts.push(traceField.replace(/\r\n/g, '\n'));
  return parts.join('\n');
}

/**
 * Automatically unescapes JSON-encoded or Logstash-escaped stack traces
 * (e.g. literal `\n` / `\t` sequences) when detected.
 */
export function maybeUnescapeStackTrace(input: string): UnescapeResult {
  if (!hasEscapedStackTrace(input)) {
    return { text: input, unescaped: false };
  }

  const trimmed = input.trim();

  // Case 1: JSON string literal (e.g. "java.lang.RuntimeException: boom\n\tat ...")
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === 'string') {
        return { text: parsed, unescaped: true };
      }
    } catch {
      // fall through to literal unescape
    }
  }

  // Case 2: JSON log object (e.g. {"timestamp":"...","level":"ERROR","stack_trace":"..."})
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const extracted = extractFromJsonObject(parsed as Record<string, unknown>);
        if (extracted) {
          return { text: extracted, unescaped: true };
        }
      }
    } catch {
      // fall through to literal unescape
    }
  }

  // Case 3: Raw escaped text snippet (e.g. pasted directly from JSON field)
  return { text: unescapeLiteral(input), unescaped: true };
}
