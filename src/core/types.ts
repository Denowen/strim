export type OutputFormat = 'plain' | 'markdown' | 'slack' | 'jira';

export type ExceptionRelation = 'root' | 'caused-by' | 'suppressed';

export type FrameKind = 'app' | 'boundary' | 'framework';

export interface StackFrame {
  kind: 'frame';
  raw: string;
  indent: string;
  module?: string;
  className: string;
  methodName: string;
  source: string;
  jarInfo?: string;
}

export interface OmittedEntry {
  kind: 'omitted';
  raw: string;
  indent: string;
  count: number;
}

export interface ReactorCheckpointEntry {
  kind: 'reactor-checkpoint';
  raw: string;
}

export interface OtherEntry {
  kind: 'other';
  raw: string;
}

export type TraceEntry =
  | StackFrame
  | OmittedEntry
  | ReactorCheckpointEntry
  | OtherEntry;

export interface ExceptionBlock {
  id: number;
  relation: ExceptionRelation;
  /** Nesting indentation depth (tabs or groups of spaces) for Suppressed: blocks. */
  depth: number;
  indent: string;
  headerLines: string[];
  exceptionClass: string;
  message: string;
  entries: TraceEntry[];
}

export interface TextSegment {
  kind: 'text';
  lines: string[];
}

export interface ChainSegment {
  kind: 'chain';
  blocks: ExceptionBlock[];
}

export type TraceSegment = TextSegment | ChainSegment;

export interface ParsedTrace {
  segments: TraceSegment[];
  hasStackTrace: boolean;
}

export interface TrimOptions {
  /** Explicit app package prefixes (e.g. ["com.acme", "io.mycompany."]). */
  appPackages?: string[];
  /** Reorder each exception chain so the deepest Caused by appears first. */
  rootCauseFirst?: boolean;
  /** Preserve critical Spring/Servlet/Security/TX framework boundaries. */
  keepCriticalBoundaries?: boolean;
  /** Minimum consecutive framework frames required to collapse. Default: 2. */
  minCollapse?: number;
  /** Mask detected secrets (JWTs, Bearer tokens, JDBC passwords, API keys). */
  maskSecrets?: boolean;
  /** Strip Logback/Log4j trailing jar metadata (~[jar:ver]). */
  stripJarInfo?: boolean;
  /** Include top hidden package hints inside collapsed summary lines. */
  includePackageHints?: boolean;
  /** Automatically unescape JSON/Logstash escaped `\n` / `\t` stack traces. Default: true. */
  autoUnescape?: boolean;
  /** Formatting wrapper for output string. */
  format?: OutputFormat;
}

export interface RenderedTextLine {
  kind: 'text';
  text: string;
}

export interface RenderedExceptionHeaderLine {
  kind: 'exception-header';
  text: string;
  relation: ExceptionRelation;
  isRootCause: boolean;
  isWrappedBy: boolean;
  isContinuation: boolean;
  exceptionClass: string;
}

export interface RenderedFrameLine {
  kind: 'frame';
  text: string;
  frameKind: FrameKind;
  boundaryLabel?: string;
  frame: StackFrame;
}

export interface RenderedCollapsedLine {
  kind: 'collapsed';
  id: string;
  text: string;
  indent: string;
  count: number;
  topPackages: string[];
  frames: StackFrame[];
}

export interface RenderedOmittedLine {
  kind: 'omitted';
  text: string;
  count: number;
}

export interface RenderedReactorCheckpointLine {
  kind: 'reactor-checkpoint';
  text: string;
}

export type RenderedLine =
  | RenderedTextLine
  | RenderedExceptionHeaderLine
  | RenderedFrameLine
  | RenderedCollapsedLine
  | RenderedOmittedLine
  | RenderedReactorCheckpointLine;

export interface SecretMatch {
  type:
    | 'jwt'
    | 'bearer-token'
    | 'basic-auth'
    | 'jdbc-password'
    | 'kv-secret'
    | 'aws-key'
    | 'github-token'
    | 'api-key';
  label: string;
  line: number;
  preview: string;
}

export interface TrimStats {
  originalLines: number;
  trimmedLines: number;
  lineSavingsPct: number;
  originalChars: number;
  trimmedChars: number;
  charSavingsPct: number;
  originalTokens: number;
  trimmedTokens: number;
  tokenSavingsPct: number;
  totalFrames: number;
  hiddenFrames: number;
  appFrames: number;
  boundaryFrames: number;
  collapsedBlocks: number;
  exceptionCount: number;
}

export interface TrimResult {
  /** Plain collapsed stack trace without markdown/slack/jira fences. */
  plainOutput: string;
  /** Formatted output applying options.format. */
  output: string;
  /** Structured lines for interactive UI rendering (click-to-expand, badges). */
  lines: RenderedLine[];
  /** Auto-detected application package prefixes sorted by frequency. */
  detectedPackages: string[];
  /** Active package prefixes actually used during classification. */
  effectivePackages: string[];
  /** Secrets detected in the original input. */
  secrets: SecretMatch[];
  /** Savings and frame breakdown statistics. */
  stats: TrimStats;
  /** Whether any Java stack trace structure was detected. */
  hasStackTrace: boolean;
  /** Whether the input was auto-unescaped from JSON / literal `\n` sequences. */
  wasUnescaped: boolean;
}
