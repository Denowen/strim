import type { SecretMatch } from './types';

interface SecretPattern {
  type: SecretMatch['type'];
  label: string;
  regex: RegExp;
  replace: (match: string, ...groups: string[]) => string;
  preview: (match: string, ...groups: string[]) => string;
  isValidMatch?: (match: string, ...groups: string[]) => boolean;
}

const PLACEHOLDER_VALUES = new Set([
  'null',
  'true',
  'false',
  'undefined',
  'none',
  'empty',
  'blank',
  'n/a',
  'na',
]);

function isPlaceholderValue(value: string): boolean {
  const cleaned = value.trim();
  if (!cleaned) return true;
  if (PLACEHOLDER_VALUES.has(cleaned.toLowerCase())) return true;
  if (/^\*+$/.test(cleaned) || /^x+$/i.test(cleaned)) return true;
  if (/^<[^>]+>$/.test(cleaned)) return true;
  if (/^\$\{[^}]+\}$/.test(cleaned)) return true;
  if (/^\[REDACTED/i.test(cleaned)) return true;
  return false;
}

function truncatePreview(value: string): string {
  const clean = value.trim();
  if (clean.length <= 12) {
    return '***';
  }
  return `${clean.slice(0, 6)}...${clean.slice(-3)}`;
}

const SECRET_PATTERNS: readonly SecretPattern[] = [
  {
    type: 'jwt',
    label: 'JWT token',
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    replace: () => '[REDACTED_JWT]',
    preview: (m) => truncatePreview(m),
  },
  {
    type: 'bearer-token',
    label: 'Bearer token',
    regex: /\b(Bearer\s+)(?!\[REDACTED)([A-Za-z0-9._~+/=-]{10,})/gi,
    replace: (_m, prefix) => `${prefix}[REDACTED_TOKEN]`,
    preview: (_m, _prefix, token) => truncatePreview(token),
  },
  {
    type: 'basic-auth',
    label: 'Basic auth header',
    regex: /\b(Basic\s+)(?!\[REDACTED)([A-Za-z0-9+/=]{12,})/gi,
    replace: (_m, prefix) => `${prefix}[REDACTED_BASIC_AUTH]`,
    preview: (_m, _prefix, token) => truncatePreview(token),
  },
  {
    type: 'jdbc-password',
    label: 'JDBC URL password',
    regex: /(jdbc:[a-z0-9+.-]+:\/\/[^:\s/@]+:)([^@\s"'<>]+)(@)/gi,
    replace: (_m, prefix, _pw, suffix) => `${prefix}[REDACTED_PASSWORD]${suffix}`,
    preview: (_m, _prefix, pw) => truncatePreview(pw),
  },
  {
    type: 'jdbc-password',
    label: 'JDBC query password',
    regex: /(jdbc:[^\s"'<>]*[?&]password=)([^&\s"'<>]+)/gi,
    replace: (_m, prefix) => `${prefix}[REDACTED_PASSWORD]`,
    preview: (_m, _prefix, pw) => truncatePreview(pw),
  },
  {
    type: 'aws-key',
    label: 'AWS access key',
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
    replace: () => '[REDACTED_AWS_KEY]',
    preview: (m) => truncatePreview(m),
  },
  {
    type: 'github-token',
    label: 'GitHub token',
    regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g,
    replace: () => '[REDACTED_GITHUB_TOKEN]',
    preview: (m) => truncatePreview(m),
  },
  {
    type: 'api-key',
    label: 'API key (sk-...)',
    regex: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/g,
    replace: () => '[REDACTED_API_KEY]',
    preview: (m) => truncatePreview(m),
  },
  {
    type: 'kv-secret',
    label: 'Key-value secret',
    regex:
      /\b(password|passwd|pwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret|auth[_-]?token)(\s*[:=]\s*)(["']?)(?!\[REDACTED)(\$\{[^}]+\}|[^\s"',;)}\]]{4,})\3/gi,
    replace: (_m, key, sep, quote) => `${key}${sep}${quote}[REDACTED]${quote}`,
    preview: (_m, key, _sep, _quote, val) => `${key}=${truncatePreview(val)}`,
    isValidMatch: (_m, _key, _sep, _quote, val) => !isPlaceholderValue(val),
  },
];

function computeLineNumber(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

/**
 * Scans text for common secrets (JWTs, Bearer/Basic auth, JDBC passwords,
 * AWS/GitHub/OpenAI-style keys, and key=value passwords/tokens).
 */
export function scanSecrets(text: string): SecretMatch[] {
  if (!text) return [];
  const matches: SecretMatch[] = [];
  const seenSpans: Array<{ start: number; end: number }> = [];

  for (const pattern of SECRET_PATTERNS) {
    const re = new RegExp(pattern.regex.source, pattern.regex.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      const overlaps = seenSpans.some((s) => start < s.end && end > s.start);
      if (overlaps) continue;
      const groups = m.slice(1).map((g) => g ?? '');
      if (pattern.isValidMatch && !pattern.isValidMatch(m[0], ...groups)) {
        continue;
      }
      seenSpans.push({ start, end });

      matches.push({
        type: pattern.type,
        label: pattern.label,
        line: computeLineNumber(text, start),
        preview: pattern.preview(m[0], ...groups),
      });
    }
  }

  matches.sort((a, b) => a.line - b.line);
  return matches;
}

/**
 * Redacts all recognized secret patterns in text.
 */
export function maskSecretsInText(text: string): string {
  if (!text) return text;
  let result = text;
  for (const pattern of SECRET_PATTERNS) {
    const re = new RegExp(pattern.regex.source, pattern.regex.flags);
    result = result.replace(re, (full, ...args) => {
      const groups = args.slice(0, args.length - 2).map((g) => String(g ?? ''));
      if (pattern.isValidMatch && !pattern.isValidMatch(full, ...groups)) {
        return full;
      }
      return pattern.replace(full, ...groups);
    });
  }
  return result;
}
