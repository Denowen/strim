import {
  detectAppPackages,
  matchesAnyPackage,
  normalizePackagePrefixes,
} from './detector';
import { parseStackTrace } from './parser';
import { isFrameworkClass, matchCriticalBoundary } from './patterns';
import { maskSecretsInText, scanSecrets } from './secrets';
import { maybeUnescapeStackTrace } from './unescape';
import type {
  ExceptionBlock,
  FrameKind,
  OutputFormat,
  RenderedLine,
  StackFrame,
  TrimOptions,
  TrimResult,
  TrimStats,
} from './types';

interface BlockGroup {
  primary: ExceptionBlock;
  suppressed: ExceptionBlock[];
}

/**
 * Estimates LLM tokens for stack traces and JVM logs without external
 * tokenizers. Better than naive chars/4 because dot-separated class names,
 * colons, brackets, and camelCase identifiers tokenize more densely.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const roughParts = text.match(/[A-Za-z]+|\d+|[^\sA-Za-z\d]/g);
  if (!roughParts) return 0;

  let tokens = 0;
  for (const part of roughParts) {
    if (/^[A-Za-z]+$/.test(part)) {
      if (part.length <= 4) {
        tokens += 1;
      } else {
        // Count camelCase humps / long words
        const humps = part.match(/[A-Z]?[a-z]+|[A-Z]+(?=[A-Z][a-z]|$)/g);
        const humpCount = humps ? humps.length : 1;
        tokens += Math.max(humpCount, Math.ceil(part.length / 5));
      }
    } else if (/^\d+$/.test(part)) {
      tokens += Math.ceil(part.length / 3);
    } else {
      tokens += 1;
    }
  }
  return Math.max(1, Math.round(tokens * 0.85));
}

function pctSavings(original: number, trimmed: number): number {
  if (original <= 0) return 0;
  const pct = ((original - trimmed) / original) * 100;
  return Math.max(0, Math.round(pct));
}

function countLines(text: string): number {
  if (!text) return 0;
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').length;
}

export function formatStackFrameText(
  frame: StackFrame,
  stripJarInfo = false,
): string {
  if (!stripJarInfo || !frame.jarInfo) return frame.raw;
  const idx = frame.raw.lastIndexOf(frame.jarInfo);
  if (idx === -1) return frame.raw;
  return frame.raw.slice(0, idx).replace(/\s+$/, '');
}

function summarizePackage(className: string): string {
  const cleaned = className.replace(/\$\$SpringCGLIB\$\$.*$/, '').replace(/\$\$EnhancerBy.*$/, '');
  const parts = cleaned.split('.');
  if (parts.length <= 2) return parts[0];
  if (parts.length === 3) return parts.slice(0, 2).join('.');
  // Keep 2 or 3 segments depending on well-known top-level names
  const firstTwo = `${parts[0]}.${parts[1]}`;
  if (
    firstTwo === 'org.springframework' ||
    firstTwo === 'org.apache' ||
    firstTwo === 'com.fasterxml' ||
    firstTwo === 'com.google' ||
    firstTwo === 'io.netty' ||
    firstTwo === 'org.hibernate' ||
    firstTwo === 'reactor.core' ||
    firstTwo === 'jdk.internal'
  ) {
    return parts.slice(0, Math.min(3, parts.length - 1)).join('.');
  }
  return firstTwo;
}

function getTopPackages(frames: StackFrame[], limit = 2): string[] {
  const counts = new Map<string, number>();
  for (const frame of frames) {
    const pkg = summarizePackage(frame.className);
    counts.set(pkg, (counts.get(pkg) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([pkg]) => pkg);
}

function groupBlocksWithSuppressed(blocks: ExceptionBlock[]): BlockGroup[] {
  const groups: BlockGroup[] = [];
  const rootDepth = blocks[0]?.depth ?? 0;
  for (const block of blocks) {
    // Keep both Suppressed: blocks and any indented Caused by: / nested blocks
    // (depth > rootDepth) attached to their owning primary exception so
    // rootCauseFirst never promotes a suppressed exception's inner cause.
    if (
      groups.length > 0 &&
      (block.relation === 'suppressed' || block.depth > rootDepth)
    ) {
      groups[groups.length - 1].suppressed.push(block);
    } else {
      groups.push({ primary: block, suppressed: [] });
    }
  }
  return groups;
}

export function formatTrimmedOutput(plain: string, format: OutputFormat): string {
  switch (format) {
    case 'markdown':
      return `\`\`\`java\n${plain}\n\`\`\``;
    case 'slack':
      return `\`\`\`\n${plain}\n\`\`\``;
    case 'jira':
      return `{code:java}\n${plain}\n{code}`;
    case 'plain':
    default:
      return plain;
  }
}

export function trimStackTrace(
  input: string,
  options: TrimOptions = {},
): TrimResult {
  const autoUnescape = options.autoUnescape ?? true;
  const unescapeRes = autoUnescape
    ? maybeUnescapeStackTrace(input)
    : { text: input, unescaped: false };
  const normalizedInput = unescapeRes.text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  const secrets = scanSecrets(normalizedInput);
  const workingInput = options.maskSecrets
    ? maskSecretsInText(normalizedInput)
    : normalizedInput;

  const rootCauseFirst = options.rootCauseFirst ?? false;
  const keepCriticalBoundaries = options.keepCriticalBoundaries ?? true;
  const minCollapse = Math.max(1, options.minCollapse ?? 2);
  const stripJarInfo = options.stripJarInfo ?? false;
  const includePackageHints = options.includePackageHints ?? true;
  const format: OutputFormat = options.format ?? 'plain';

  const parsed = parseStackTrace(workingInput);
  const detectedPackages = detectAppPackages(parsed);
  const userPackages = normalizePackagePrefixes(options.appPackages);
  const effectivePackages =
    userPackages.length > 0 ? userPackages : detectedPackages;

  const renderedLines: RenderedLine[] = [];
  let totalFrames = 0;
  let hiddenFrames = 0;
  let appFrames = 0;
  let boundaryFrames = 0;
  let collapsedBlocks = 0;
  let exceptionCount = 0;
  let collapsedIdCounter = 1;

  const classifyFrame = (
    frame: StackFrame,
  ): { kind: FrameKind; boundaryLabel?: string } => {
    const isExplicitApp =
      userPackages.length > 0 && matchesAnyPackage(frame.className, userPackages);
    if (isExplicitApp) {
      return { kind: 'app' };
    }

    if (isFrameworkClass(frame.className)) {
      if (keepCriticalBoundaries) {
        const boundary = matchCriticalBoundary(frame.className, frame.methodName);
        if (boundary) {
          return { kind: 'boundary', boundaryLabel: boundary };
        }
      }
      return { kind: 'framework' };
    }

    if (
      effectivePackages.length > 0 &&
      matchesAnyPackage(frame.className, effectivePackages)
    ) {
      return { kind: 'app' };
    }

    // If user explicitly provided package prefixes, anything outside them is noise
    if (userPackages.length > 0) {
      return { kind: 'framework' };
    }

    // Default: unknown non-framework package is treated as app code
    return { kind: 'app' };
  };

  const renderFrameText = (frame: StackFrame): string =>
    formatStackFrameText(frame, stripJarInfo);

  const renderBlock = (
    block: ExceptionBlock,
    headerMode: 'original' | 'root-cause' | 'wrapped-by',
  ) => {
    exceptionCount++;

    // Render header lines
    block.headerLines.forEach((rawLine, idx) => {
      if (idx === 0) {
        let text = rawLine;
        let isRootCause = false;
        let isWrappedBy = false;

        if (headerMode === 'root-cause') {
          const stripped = rawLine.replace(/^[ \t]*Caused by:\s+/, '');
          text = `[ROOT CAUSE] ${stripped}`;
          isRootCause = true;
        } else if (headerMode === 'wrapped-by') {
          const stripped = rawLine.replace(/^[ \t]*Caused by:\s+/, '');
          text = `Wrapped by: ${stripped}`;
          isWrappedBy = true;
        }

        renderedLines.push({
          kind: 'exception-header',
          text,
          relation: block.relation,
          isRootCause,
          isWrappedBy,
          isContinuation: false,
          exceptionClass: block.exceptionClass,
        });
      } else {
        renderedLines.push({
          kind: 'exception-header',
          text: rawLine,
          relation: block.relation,
          isRootCause: false,
          isWrappedBy: false,
          isContinuation: true,
          exceptionClass: block.exceptionClass,
        });
      }
    });

    // Render entries with collapsing + boundary deduplication
    let noiseBuffer: StackFrame[] = [];
    let lastBoundaryLabel: string | undefined;

    const flushNoise = (resetBoundaryDedup: boolean) => {
      if (noiseBuffer.length === 0) {
        if (resetBoundaryDedup) lastBoundaryLabel = undefined;
        return;
      }

      if (noiseBuffer.length >= minCollapse) {
        const count = noiseBuffer.length;
        const indent = noiseBuffer[0].indent;
        const topPackages = getTopPackages(noiseBuffer, 2);
        const hint =
          includePackageHints && topPackages.length > 0
            ? ` (${topPackages.join(', ')})`
            : '';
        const noun = count === 1 ? 'frame' : 'frames';
        const summaryText = `${indent}[... ${count} framework ${noun} hidden${hint} ...]`;

        hiddenFrames += count;
        collapsedBlocks++;
        renderedLines.push({
          kind: 'collapsed',
          id: `c-${collapsedIdCounter++}`,
          text: summaryText,
          indent,
          count,
          topPackages,
          frames: noiseBuffer,
        });
      } else {
        for (const f of noiseBuffer) {
          renderedLines.push({
            kind: 'frame',
            text: renderFrameText(f),
            frameKind: 'framework',
            frame: f,
          });
        }
      }

      noiseBuffer = [];
      if (resetBoundaryDedup) {
        lastBoundaryLabel = undefined;
      }
    };

    for (const entry of block.entries) {
      if (entry.kind === 'frame') {
        totalFrames++;
        const { kind, boundaryLabel } = classifyFrame(entry);

        if (kind === 'app') {
          flushNoise(true);
          appFrames++;
          renderedLines.push({
            kind: 'frame',
            text: renderFrameText(entry),
            frameKind: 'app',
            frame: entry,
          });
        } else if (kind === 'boundary') {
          // Deduplicate consecutive frames carrying the same boundary label
          // within the same framework noise region.
          if (boundaryLabel && boundaryLabel === lastBoundaryLabel) {
            noiseBuffer.push(entry);
            continue;
          }
          flushNoise(false);
          lastBoundaryLabel = boundaryLabel;
          boundaryFrames++;
          renderedLines.push({
            kind: 'frame',
            text: renderFrameText(entry),
            frameKind: 'boundary',
            boundaryLabel,
            frame: entry,
          });
        } else {
          noiseBuffer.push(entry);
        }
      } else if (entry.kind === 'omitted') {
        flushNoise(true);
        renderedLines.push({
          kind: 'omitted',
          text: entry.raw,
          count: entry.count,
        });
      } else if (entry.kind === 'reactor-checkpoint') {
        flushNoise(true);
        renderedLines.push({
          kind: 'reactor-checkpoint',
          text: entry.raw,
        });
      } else {
        flushNoise(true);
        renderedLines.push({
          kind: 'text',
          text: entry.raw,
        });
      }
    }

    flushNoise(true);
  };

  for (const segment of parsed.segments) {
    if (segment.kind === 'text') {
      for (const text of segment.lines) {
        renderedLines.push({ kind: 'text', text });
      }
      continue;
    }

    if (rootCauseFirst && segment.blocks.length > 1) {
      const groups = groupBlocksWithSuppressed(segment.blocks);
      if (groups.length > 1) {
        const reversed = [...groups].reverse();
        reversed.forEach((group, idx) => {
          const mode = idx === 0 ? 'root-cause' : 'wrapped-by';
          renderBlock(group.primary, mode);
          for (const sup of group.suppressed) {
            renderBlock(sup, 'original');
          }
        });
        continue;
      }
    }

    for (const block of segment.blocks) {
      renderBlock(block, 'original');
    }
  }

  const plainOutput = renderedLines.map((l) => l.text).join('\n');
  const output = formatTrimmedOutput(plainOutput, format);

  const originalLines = countLines(normalizedInput);
  const trimmedLines = countLines(plainOutput);
  const originalChars = normalizedInput.length;
  const trimmedChars = plainOutput.length;
  const originalTokens = estimateTokens(normalizedInput);
  const trimmedTokens = estimateTokens(plainOutput);

  const stats: TrimStats = {
    originalLines,
    trimmedLines,
    lineSavingsPct: pctSavings(originalLines, trimmedLines),
    originalChars,
    trimmedChars,
    charSavingsPct: pctSavings(originalChars, trimmedChars),
    originalTokens,
    trimmedTokens,
    tokenSavingsPct: pctSavings(originalTokens, trimmedTokens),
    totalFrames,
    hiddenFrames,
    appFrames,
    boundaryFrames,
    collapsedBlocks,
    exceptionCount,
  };

  return {
    plainOutput,
    output,
    lines: renderedLines,
    detectedPackages,
    effectivePackages,
    secrets,
    stats,
    hasStackTrace: parsed.hasStackTrace,
    wasUnescaped: unescapeRes.unescaped,
  };
}
