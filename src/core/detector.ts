import { isFrameworkClass } from './patterns';
import type { ParsedTrace } from './types';

const COUNTRY_SLDS = new Set([
  'co',
  'com',
  'net',
  'org',
  'gov',
  'edu',
  'ac',
  'gen',
  'bel',
  'pol',
]);

const TWO_LETTER_CC = /^[a-z]{2}$/;

function extractPackageName(className: string): string | undefined {
  const cleaned = className.replace(/\$\$SpringCGLIB\$\$.*$/, '').replace(/\$\$EnhancerBy.*$/, '');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastDot <= 0) {
    return undefined;
  }
  const pkg = cleaned.slice(0, lastDot);
  if (!pkg || pkg === '<unknown>') {
    return undefined;
  }
  return pkg;
}

function getBasePrefix(pkg: string): string {
  const parts = pkg.split('.');
  if (parts.length >= 3) {
    // Handle country SLDs like tr.com.acme, co.uk.acme, uk.co.acme
    if (
      (TWO_LETTER_CC.test(parts[0]) && COUNTRY_SLDS.has(parts[1])) ||
      (COUNTRY_SLDS.has(parts[0]) && TWO_LETTER_CC.test(parts[1]))
    ) {
      return parts.slice(0, 3).join('.');
    }
  }
  return parts.length >= 2 ? parts.slice(0, 2).join('.') : parts[0];
}

/**
 * Automatically infers application package prefixes from non-framework stack
 * frames, sorted by frequency descending.
 */
export function detectAppPackages(parsed: ParsedTrace): string[] {
  const pkgCounts = new Map<string, number>();

  for (const segment of parsed.segments) {
    if (segment.kind !== 'chain') continue;
    for (const block of segment.blocks) {
      for (const entry of block.entries) {
        if (entry.kind !== 'frame') continue;
        if (isFrameworkClass(entry.className)) continue;

        const pkg = extractPackageName(entry.className);
        if (!pkg) continue;
        pkgCounts.set(pkg, (pkgCounts.get(pkg) ?? 0) + 1);
      }
    }
  }

  if (pkgCounts.size === 0) return [];

  // Group by 2-segment (or country-SLD 3-segment) root, and refine to 3rd segment
  // when every observed class under that root shares the same 3rd segment.
  const rootGroups = new Map<
    string,
    { count: number; thirdSegments: Set<string>; hasShorter: boolean }
  >();

  for (const [pkg, count] of pkgCounts.entries()) {
    const base = getBasePrefix(pkg);
    let group = rootGroups.get(base);
    if (!group) {
      group = { count: 0, thirdSegments: new Set(), hasShorter: false };
      rootGroups.set(base, group);
    }
    group.count += count;

    const baseDepth = base.split('.').length;
    const pkgParts = pkg.split('.');
    if (pkgParts.length > baseDepth) {
      group.thirdSegments.add(pkgParts[baseDepth]);
    } else {
      group.hasShorter = true;
    }
  }

  const results: Array<{ prefix: string; count: number }> = [];
  for (const [base, group] of rootGroups.entries()) {
    if (group.thirdSegments.size === 1 && !group.hasShorter) {
      const onlyChild = [...group.thirdSegments][0];
      results.push({ prefix: `${base}.${onlyChild}`, count: group.count });
    } else {
      results.push({ prefix: base, count: group.count });
    }
  }

  results.sort((a, b) => b.count - a.count || a.prefix.localeCompare(b.prefix));
  return results.map((r) => r.prefix);
}

/**
 * Normalizes user-supplied package prefixes (accepts comma-separated entries
 * and trailing dots/wildcards like `com.acme.*`).
 */
export function normalizePackagePrefixes(raw: string[] | undefined): string[] {
  if (!raw || raw.length === 0) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    for (const part of item.split(',')) {
      const cleaned = part.trim().replace(/\.\*$/, '').replace(/\*$/, '').replace(/\.+$/, '');
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        out.push(cleaned);
      }
    }
  }
  return out;
}

export function matchesAnyPackage(className: string, prefixes: string[]): boolean {
  for (const prefix of prefixes) {
    if (className === prefix || className.startsWith(`${prefix}.`)) {
      return true;
    }
    // Also match when prefix is a full class name with inner/proxy classes
    if (className.startsWith(`${prefix}$`)) {
      return true;
    }
  }
  return false;
}
