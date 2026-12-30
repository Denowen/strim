import type {
  ExceptionBlock,
  ExceptionRelation,
  ParsedTrace,
  StackFrame,
  TraceSegment,
} from './types';

// Matches Java / Kotlin stack frames including:
// - Optional Java 9+ module prefix: `java.base/`, `app//`, `my.mod@1.0/`, `platform/java.sql@21.0.2/`
// - Class names with `$` and CGLIB suffixes: `com.acme.OrderService$$SpringCGLIB$$0`
// - Methods including `<init>`, `<clinit>`, `lambda$foo$0`, Kotlin backtick/spaced test names
// - Source location inside parentheses (file:line, Native Method, Unknown Source)
// - Optional Logback/Log4j trailing jar info: `~[spring-core-6.2.0.jar:6.2.0]` or `[classes/:na]`
const FRAME_RE =
  /^([ \t]*)at\s+(?:([A-Za-z0-9_.$@-]*\/(?:[A-Za-z0-9_.$@-]*\/)?))?([A-Za-z0-9_.$<>[\]]+)\.([^(\r\n/]+?)\(([^)]*)\)(?:\s+(~?\[[^\]]+\]))?\s*$/;

const OMITTED_RE =
  /^([ \t]*)\.\.\.\s+(\d+)\s+(?:more|common frames omitted)\s*$/;

const CAUSED_BY_RE = /^([ \t]*)Caused by:\s+(.+)$/;
const SUPPRESSED_RE = /^([ \t]*)Suppressed:\s+(.+)$/;

const REACTOR_OBSERVED_RE =
  /^[ \t]*Error has been observed at the following site\(s\):\s*$/;
const REACTOR_ASSEMBLY_RE =
  /^[ \t]*Assembly trace from producer\b.*$/;
const REACTOR_ORIGINAL_RE = /^[ \t]*Original Stack Trace:\s*$/;
const REACTOR_SITE_RE = /^[ \t]*\|_\s+.*$/;
const REACTOR_BULLET_RE = /^[ \t]*\*?__\s+.*$/;
const REACTOR_DETAIL_RE = /^[ \t]*Stack trace:\s*$/;

// Matches `Exception in thread "main" java.lang.NullPointerException: boom`
const THREAD_EXCEPTION_RE =
  /^Exception in thread "[^"]+"\s+([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_$]+)+)(?::\s*(.*))?$/;

// Looks like a JVM exception header line, e.g.:
//   org.springframework.dao.DataIntegrityViolationException: could not execute statement
//   java.lang.NullPointerException
//   Suppressed: java.io.IOException: Stream closed
//   Caused by: org.postgresql.util.PSQLException: ERROR: ...
//   ERROR ... : com.acme.FooException: boom (captured after prefix stripping)
const EXCEPTION_CLASS_RE =
  /^([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_$]+)*(?:Exception|Error|Throwable))(?::\s*(.*))?$/;

// Broader fallback when the next line is a stack frame (supports custom throwable names
// like `reactor.core.Exceptions$ReactiveException` or `kotlinx.coroutines.CancellationException`)
const ANY_CLASS_HEADER_RE =
  /^([A-Za-z_][A-Za-z0-9_$]*(?:\.[A-Za-z0-9_$]+)+)(?::\s*(.*))?$/;

// Spring Boot / Logback timestamped log prefix:
// e.g. "2026-12-30T19:42:10.123+03:00 ERROR 12345 --- [orders] [nio-8080-exec-3] c.a.o.OrderController : msg"
const LOG_LINE_PREFIX_RE =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?\s+(?:TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\b/;

const TAB_WIDTH = 4;

function measureDepth(indent: string): number {
  let width = 0;
  for (const ch of indent) {
    width += ch === '\t' ? TAB_WIDTH : 1;
  }
  return Math.floor(width / 2);
}

function parseFrame(line: string): StackFrame | undefined {
  const m = FRAME_RE.exec(line);
  if (!m) return undefined;

  const [, indent, rawModule, className, methodName, source, jarInfo] = m;
  return {
    kind: 'frame',
    raw: line,
    indent,
    module: rawModule ? rawModule.replace(/\/+$/, '') || undefined : undefined,
    className,
    methodName,
    source,
    jarInfo: jarInfo || undefined,
  };
}

function parseExceptionSpec(spec: string): {
  exceptionClass: string;
  message: string;
} {
  const trimmed = spec.trim();
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx === -1) {
    return { exceptionClass: trimmed, message: '' };
  }
  const left = trimmed.slice(0, colonIdx).trim();
  const right = trimmed.slice(colonIdx + 1).trim();
  // Guard against accidental colons inside spaces-only non-class headers
  if (/\s/.test(left)) {
    return { exceptionClass: trimmed, message: '' };
  }
  return { exceptionClass: left, message: right };
}

function isLikelyRootExceptionHeader(
  lines: string[],
  index: number,
): { exceptionClass: string; message: string } | undefined {
  const line = lines[index];
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  if (LOG_LINE_PREFIX_RE.test(trimmed)) return undefined;
  if (FRAME_RE.test(line) || OMITTED_RE.test(line)) return undefined;
  if (CAUSED_BY_RE.test(line) || SUPPRESSED_RE.test(line)) return undefined;

  const threadExc = THREAD_EXCEPTION_RE.exec(trimmed);
  if (threadExc) {
    return {
      exceptionClass: threadExc[1],
      message: threadExc[2] ?? '',
    };
  }

  const strong = EXCEPTION_CLASS_RE.exec(trimmed);
  if (strong) {
    return {
      exceptionClass: strong[1],
      message: strong[2] ?? '',
    };
  }

  // Fallback: accept a qualified class name if a frame or Reactor header appears shortly after
  const weak = ANY_CLASS_HEADER_RE.exec(trimmed);
  if (weak && !trimmed.includes(' ')) {
    const lookaheadLimit = Math.min(lines.length, index + 6);
    for (let j = index + 1; j < lookaheadLimit; j++) {
      const next = lines[j];
      if (!next.trim()) continue;
      if (
        FRAME_RE.test(next) ||
        REACTOR_OBSERVED_RE.test(next) ||
        REACTOR_ASSEMBLY_RE.test(next) ||
        CAUSED_BY_RE.test(next) ||
        SUPPRESSED_RE.test(next)
      ) {
        return {
          exceptionClass: weak[1],
          message: weak[2] ?? '',
        };
      }
      if (LOG_LINE_PREFIX_RE.test(next.trim())) break;
    }
  } else if (weak) {
    const lookaheadLimit = Math.min(lines.length, index + 5);
    for (let j = index + 1; j < lookaheadLimit; j++) {
      const next = lines[j];
      if (!next.trim()) continue;
      if (FRAME_RE.test(next) || OMITTED_RE.test(next)) {
        return {
          exceptionClass: weak[1],
          message: weak[2] ?? '',
        };
      }
      if (LOG_LINE_PREFIX_RE.test(next.trim())) break;
    }
  }

  return undefined;
}

function isNextNonEmptyLineChainContinuation(lines: string[], index: number): boolean {
  for (let j = index + 1; j < lines.length; j++) {
    const l = lines[j];
    if (!l.trim()) continue;
    return (
      FRAME_RE.test(l) ||
      OMITTED_RE.test(l) ||
      CAUSED_BY_RE.test(l) ||
      SUPPRESSED_RE.test(l) ||
      REACTOR_OBSERVED_RE.test(l) ||
      REACTOR_ASSEMBLY_RE.test(l) ||
      REACTOR_ORIGINAL_RE.test(l) ||
      REACTOR_SITE_RE.test(l) ||
      REACTOR_BULLET_RE.test(l) ||
      REACTOR_DETAIL_RE.test(l)
    );
  }
  return false;
}

export function parseStackTrace(input: string): ParsedTrace {
  if (!input) {
    return { segments: [], hasStackTrace: false };
  }

  const lines = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const segments: TraceSegment[] = [];
  let currentText: string[] = [];
  let currentChain: ExceptionBlock[] | null = null;
  let currentBlock: ExceptionBlock | null = null;
  let nextBlockId = 1;
  let inHeaderContinuation = false;
  let inReactorSection = false;
  let hasStackTrace = false;

  const flushText = () => {
    if (currentText.length > 0) {
      segments.push({ kind: 'text', lines: currentText });
      currentText = [];
    }
  };

  const flushChain = () => {
    if (currentChain && currentChain.length > 0) {
      segments.push({ kind: 'chain', blocks: currentChain });
    }
    currentChain = null;
    currentBlock = null;
    inHeaderContinuation = false;
    inReactorSection = false;
  };

  const startBlock = (
    relation: ExceptionRelation,
    rawHeader: string,
    indent: string,
    exceptionClass: string,
    message: string,
  ) => {
    if (relation === 'root' || !currentChain) {
      flushChain();
      flushText();
      currentChain = [];
    }
    const block: ExceptionBlock = {
      id: nextBlockId++,
      relation: currentChain.length === 0 ? 'root' : relation,
      depth: measureDepth(indent),
      indent,
      headerLines: [rawHeader],
      exceptionClass,
      message,
      entries: [],
    };
    currentChain.push(block);
    currentBlock = block;
    inHeaderContinuation = true;
    inReactorSection = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Stack frame line
    const frame = parseFrame(line);
    if (frame) {
      hasStackTrace = true;
      if (!currentBlock) {
        // Orphan stack trace without an exception header line
        flushText();
        currentChain = [];
        const orphan: ExceptionBlock = {
          id: nextBlockId++,
          relation: 'root',
          depth: 0,
          indent: '',
          headerLines: [],
          exceptionClass: '',
          message: '',
          entries: [],
        };
        currentChain.push(orphan);
        currentBlock = orphan;
      }
      inHeaderContinuation = false;
      inReactorSection = false;
      currentBlock.entries.push(frame);
      continue;
    }

    // 2. "... N more" / "... N common frames omitted"
    const omitted = OMITTED_RE.exec(line);
    if (omitted && currentBlock) {
      hasStackTrace = true;
      inHeaderContinuation = false;
      inReactorSection = false;
      currentBlock.entries.push({
        kind: 'omitted',
        raw: line,
        indent: omitted[1],
        count: Number.parseInt(omitted[2], 10),
      });
      continue;
    }

    // 3. Caused by:
    const caused = CAUSED_BY_RE.exec(line);
    if (caused && (currentBlock || isNextNonEmptyLineChainContinuation(lines, i))) {
      hasStackTrace = true;
      const spec = parseExceptionSpec(caused[2]);
      startBlock('caused-by', line, caused[1], spec.exceptionClass, spec.message);
      continue;
    }

    // 4. Suppressed:
    const suppressed = SUPPRESSED_RE.exec(line);
    if (suppressed && (currentBlock || isNextNonEmptyLineChainContinuation(lines, i))) {
      hasStackTrace = true;
      const spec = parseExceptionSpec(suppressed[2]);
      startBlock('suppressed', line, suppressed[1], spec.exceptionClass, spec.message);
      continue;
    }

    // 5. Reactor WebFlux / Project Reactor assembly checkpoints
    if (
      currentBlock &&
      (REACTOR_OBSERVED_RE.test(line) ||
        REACTOR_ASSEMBLY_RE.test(line) ||
        REACTOR_ORIGINAL_RE.test(line) ||
        REACTOR_SITE_RE.test(line) ||
        REACTOR_BULLET_RE.test(line) ||
        (inReactorSection && REACTOR_DETAIL_RE.test(line)))
    ) {
      hasStackTrace = true;
      inHeaderContinuation = false;
      inReactorSection =
        REACTOR_OBSERVED_RE.test(line) ||
        REACTOR_ASSEMBLY_RE.test(line) ||
        REACTOR_SITE_RE.test(line) ||
        REACTOR_BULLET_RE.test(line);
      currentBlock.entries.push({ kind: 'reactor-checkpoint', raw: line });
      continue;
    }

    // 6. Inside an active chain: handle header continuations, blank lines, and new roots
    if (currentBlock) {
      if (LOG_LINE_PREFIX_RE.test(line.trim())) {
        // A fresh timestamped log entry terminates the previous stack trace chain
        flushChain();
        currentText.push(line);
        continue;
      }

      if (inReactorSection) {
        if (!line.trim()) {
          currentBlock.entries.push({ kind: 'reactor-checkpoint', raw: line });
          continue;
        }
        // Check if this starts a Reactor frame line or nested detail line
        if (/^[ \t]+/.test(line) || line.startsWith('Error ')) {
          currentBlock.entries.push({ kind: 'reactor-checkpoint', raw: line });
          continue;
        }
        inReactorSection = false;
      }

      if (inHeaderContinuation && currentBlock.headerLines.length > 0) {
        // If line is blank right after a header, keep it as text only if no frame follows
        if (!line.trim()) {
          if (isNextNonEmptyLineChainContinuation(lines, i)) {
            currentBlock.headerLines.push(line);
            continue;
          }
          flushChain();
          currentText.push(line);
          continue;
        }
        // Non-frame continuation line belonging to multiline exception message
        currentBlock.headerLines.push(line);
        continue;
      }

      // After frames have already been seen inside a block:
      if (!line.trim()) {
        if (isNextNonEmptyLineChainContinuation(lines, i)) {
          currentBlock.entries.push({ kind: 'other', raw: line });
          continue;
        }
        flushChain();
        currentText.push(line);
        continue;
      }

      // A new root exception header immediately following another trace without blank line
      const newRoot = isLikelyRootExceptionHeader(lines, i);
      if (newRoot && currentBlock.entries.some((e) => e.kind === 'frame')) {
        startBlock('root', line, '', newRoot.exceptionClass, newRoot.message);
        continue;
      }

      // Otherwise exit the current stack trace chain
      flushChain();
      currentText.push(line);
      continue;
    }

    // 7. Not inside a chain: check if this line starts a new exception chain
    const rootHeader = isLikelyRootExceptionHeader(lines, i);
    if (rootHeader) {
      // Confirm either it's a strong exception class followed by a frame/chain, or has header continuation
      let lookaheadOk = false;
      const limit = Math.min(lines.length, i + 12);
      for (let j = i + 1; j < limit; j++) {
        const next = lines[j];
        if (LOG_LINE_PREFIX_RE.test(next.trim())) break;
        if (
          FRAME_RE.test(next) ||
          OMITTED_RE.test(next) ||
          CAUSED_BY_RE.test(next) ||
          SUPPRESSED_RE.test(next) ||
          REACTOR_OBSERVED_RE.test(next) ||
          REACTOR_ASSEMBLY_RE.test(next)
        ) {
          lookaheadOk = true;
          break;
        }
      }
      if (lookaheadOk) {
        hasStackTrace = true;
        startBlock('root', line, '', rootHeader.exceptionClass, rootHeader.message);
        continue;
      }
    }

    currentText.push(line);
  }

  flushChain();
  flushText();

  return { segments, hasStackTrace };
}
