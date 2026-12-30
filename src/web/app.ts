import {
  formatStackFrameText,
  formatTrimmedOutput,
  trimStackTrace,
} from '../core';
import type { OutputFormat, RenderedCollapsedLine, TrimResult } from '../core';
import { TRACE_SAMPLES } from './samples';

interface AppState {
  input: string;
  activeSampleId: string | null;
  appPackagesRaw: string;
  rootCauseFirst: boolean;
  keepCriticalBoundaries: boolean;
  stripJarInfo: boolean;
  maskSecrets: boolean;
  format: OutputFormat;
  expandedIds: Set<string>;
  theme: 'dark' | 'light';
  cliModalOpen: boolean;
}

const THEME_STORAGE_KEY = 'strim-theme';
const PREFS_STORAGE_KEY = 'strim-prefs';
const GITHUB_REPO_URL = 'https://github.com/Denowen/strim';

interface SavedPrefs {
  appPackagesRaw?: string;
  rootCauseFirst?: boolean;
  keepCriticalBoundaries?: boolean;
  stripJarInfo?: boolean;
  format?: OutputFormat;
}

const VALID_FORMATS = new Set<OutputFormat>(['plain', 'markdown', 'slack', 'jira']);

function loadSavedPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const obj = parsed as Record<string, unknown>;
    return {
      appPackagesRaw:
        typeof obj.appPackagesRaw === 'string' ? obj.appPackagesRaw : undefined,
      rootCauseFirst:
        typeof obj.rootCauseFirst === 'boolean' ? obj.rootCauseFirst : undefined,
      keepCriticalBoundaries:
        typeof obj.keepCriticalBoundaries === 'boolean'
          ? obj.keepCriticalBoundaries
          : undefined,
      stripJarInfo:
        typeof obj.stripJarInfo === 'boolean' ? obj.stripJarInfo : undefined,
      format:
        typeof obj.format === 'string' && VALID_FORMATS.has(obj.format as OutputFormat)
          ? (obj.format as OutputFormat)
          : undefined,
    };
  } catch {
    return {};
  }
}

function savePrefs(state: AppState): void {
  try {
    const payload: SavedPrefs = {
      appPackagesRaw: state.appPackagesRaw,
      rootCauseFirst: state.rootCauseFirst,
      keepCriticalBoundaries: state.keepCriticalBoundaries,
      stripJarInfo: state.stripJarInfo,
      format: state.format,
    };
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage failures
  }
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage failures
  }
  return 'dark';
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatBytes(chars: number): string {
  if (chars < 1024) return `${chars} B`;
  return `${(chars / 1024).toFixed(1)} KB`;
}

function makeToggleChip(
  label: string,
  checked: boolean,
  onChange: (next: boolean) => void,
  extraClass?: string,
  badgeText?: string,
): HTMLLabelElement {
  const wrapper = el('label', `toggle-chip${checked ? ' checked' : ''}${extraClass ? ` ${extraClass}` : ''}`);
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));

  wrapper.appendChild(input);
  wrapper.appendChild(document.createTextNode(label));

  if (badgeText) {
    const badge = el('span', 'count-badge', badgeText);
    wrapper.appendChild(badge);
  }
  return wrapper;
}

export function mountApp(root: HTMLElement): void {
  const defaultSample = TRACE_SAMPLES[0];
  const savedPrefs = loadSavedPrefs();

  const state: AppState = {
    input: defaultSample.content,
    activeSampleId: defaultSample.id,
    appPackagesRaw: savedPrefs.appPackagesRaw ?? '',
    rootCauseFirst: savedPrefs.rootCauseFirst ?? false,
    keepCriticalBoundaries: savedPrefs.keepCriticalBoundaries ?? true,
    stripJarInfo: savedPrefs.stripJarInfo ?? false,
    maskSecrets: false,
    format: savedPrefs.format ?? 'plain',
    expandedIds: new Set(),
    theme: loadInitialTheme(),
    cliModalOpen: false,
  };

  document.documentElement.setAttribute('data-theme', state.theme);

  let lastResult: TrimResult = trimStackTrace(state.input);
  let copyTimer: number | undefined;

  // Build static shell once
  const shell = el('div', 'app-shell');

  // Topbar
  const topbar = el('header', 'topbar');
  const brand = el('div', 'brand');
  const brandMark = el('div', 'brand-mark');
  brandMark.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M4 7h16M4 12h9M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="color:var(--accent)"/>' +
    '<circle cx="18" cy="12" r="2.2" fill="currentColor" style="color:var(--success)"/>' +
    '</svg>';
  const brandText = el('div', 'brand-text');
  const h1 = el('h1');
  h1.appendChild(document.createTextNode('strim'));
  const trustBadge = el('span', 'trust-badge');
  trustBadge.appendChild(el('span', 'trust-dot'));
  trustBadge.appendChild(document.createTextNode('100% Client-Side · Zero Network'));
  h1.appendChild(trustBadge);
  const subtitle = el('div', 'brand-subtitle', 'Java / Spring Boot stack trace noise collapser');
  brandText.append(h1, subtitle);
  brand.append(brandMark, brandText);

  const topActions = el('div', 'topbar-actions');
  const cliBtn = el('button', 'btn btn-ghost', 'CLI');
  cliBtn.type = 'button';
  cliBtn.title = 'Show CLI quick-start commands';

  const githubLink = el('a', 'btn btn-ghost', 'GitHub');
  githubLink.href = GITHUB_REPO_URL;
  githubLink.target = '_blank';
  githubLink.rel = 'noopener noreferrer';

  const themeBtn = el('button', 'btn btn-ghost', state.theme === 'dark' ? 'Light' : 'Dark');
  themeBtn.type = 'button';
  themeBtn.title = 'Toggle color theme';

  topActions.append(cliBtn, githubLink, themeBtn);
  topbar.append(brand, topActions);

  // Metrics bar
  const metricsBar = el('section', 'metrics-bar');
  metricsBar.setAttribute('aria-label', 'Compression metrics');

  const mLinesVal = el('div', 'metric-value');
  const mTokensVal = el('div', 'metric-value');
  const mSizeVal = el('div', 'metric-value');
  const mHiddenVal = el('div', 'metric-value');

  const makeMetricCard = (label: string, valEl: HTMLElement) => {
    const card = el('div', 'metric-card');
    card.append(el('span', 'metric-label', label), valEl);
    return card;
  };

  metricsBar.append(
    makeMetricCard('Lines', mLinesVal),
    makeMetricCard('Est. LLM Tokens', mTokensVal),
    makeMetricCard('Payload Size', mSizeVal),
    makeMetricCard('Hidden Frames', mHiddenVal),
  );

  // Secret warning banner
  const secretBanner = el('div', 'secret-banner hidden');
  secretBanner.setAttribute('role', 'alert');
  const secretBannerInfo = el('div', 'secret-banner-info');
  const maskNowBtn = el('button', 'btn btn-sm', 'Mask secrets');
  maskNowBtn.type = 'button';
  secretBanner.append(secretBannerInfo, maskNowBtn);

  // Controls toolbar
  const controlsBar = el('section', 'controls-bar');
  const pkgGroup = el('div', 'pkg-group');
  const pkgLabel = el('label', 'pkg-label', 'App packages:');
  pkgLabel.htmlFor = 'pkg-input';
  const pkgInput = el('input', 'pkg-input');
  pkgInput.id = 'pkg-input';
  pkgInput.type = 'text';
  pkgInput.placeholder = 'Auto-detect (e.g. com.acme)';
  pkgInput.spellcheck = false;
  pkgInput.value = state.appPackagesRaw;
  const detectedChips = el('div', 'detected-chips');
  pkgGroup.append(pkgLabel, pkgInput, detectedChips);

  const togglesGroup = el('div', 'toggles-group');
  controlsBar.append(pkgGroup, togglesGroup);

  // Workspace split view
  const workspace = el('main', 'workspace');

  // Input pane
  const inputPane = el('section', 'pane');
  const inputHeader = el('div', 'pane-header');
  inputHeader.appendChild(el('div', 'pane-title', 'Raw Stack Trace'));
  const inputActions = el('div', 'pane-actions');
  const pasteBtn = el('button', 'btn btn-sm btn-ghost', 'Paste');
  pasteBtn.type = 'button';
  const clearBtn = el('button', 'btn btn-sm btn-ghost', 'Clear');
  clearBtn.type = 'button';
  inputActions.append(pasteBtn, clearBtn);
  inputHeader.appendChild(inputActions);

  const samplesStrip = el('div', 'samples-strip');
  samplesStrip.appendChild(el('span', 'samples-label', 'Samples:'));
  const sampleButtons = new Map<string, HTMLButtonElement>();
  for (const sample of TRACE_SAMPLES) {
    const sBtn = el('button', 'sample-btn', sample.label);
    sBtn.type = 'button';
    sBtn.title = sample.description;
    sBtn.addEventListener('click', () => {
      state.input = sample.content;
      state.activeSampleId = sample.id;
      state.expandedIds.clear();
      textarea.value = state.input;
      render();
    });
    sampleButtons.set(sample.id, sBtn);
    samplesStrip.appendChild(sBtn);
  }

  const textarea = el('textarea', 'input-textarea');
  textarea.placeholder = 'Paste a Java / Spring Boot / Kotlin stack trace here, or drop a .log / .txt file...';
  textarea.spellcheck = false;
  textarea.value = state.input;
  textarea.setAttribute('aria-label', 'Raw Java stack trace input');

  const inputFooter = el('div', 'pane-footer');
  const inputFooterLeft = el('span', undefined, 'Drag & drop .log or .txt files here');
  const inputFooterRight = el('span');
  inputFooter.append(inputFooterLeft, inputFooterRight);

  inputPane.append(inputHeader, samplesStrip, textarea, inputFooter);

  // Output pane
  const outputPane = el('section', 'pane');
  const outputHeader = el('div', 'pane-header');
  outputHeader.appendChild(el('div', 'pane-title', 'Trimmed Output'));
  const outputActions = el('div', 'pane-actions');

  const expandAllBtn = el('button', 'btn btn-sm btn-ghost', 'Expand All');
  expandAllBtn.type = 'button';

  const formatSelect = el('div', 'format-select');
  formatSelect.setAttribute('role', 'group');
  formatSelect.setAttribute('aria-label', 'Output format');
  const formatDefs: Array<{ id: OutputFormat; label: string }> = [
    { id: 'plain', label: 'Plain' },
    { id: 'markdown', label: 'Markdown' },
    { id: 'slack', label: 'Slack' },
    { id: 'jira', label: 'Jira' },
  ];
  const formatButtons = new Map<OutputFormat, HTMLButtonElement>();
  for (const def of formatDefs) {
    const fBtn = el('button', 'format-btn', def.label);
    fBtn.type = 'button';
    fBtn.addEventListener('click', () => {
      state.format = def.id;
      savePrefs(state);
      render();
    });
    formatButtons.set(def.id, fBtn);
    formatSelect.appendChild(fBtn);
  }

  const downloadBtn = el('button', 'btn btn-sm btn-ghost', 'Download');
  downloadBtn.type = 'button';
  downloadBtn.title = 'Download trimmed output';

  const copyBtn = el('button', 'btn btn-sm btn-primary', 'Copy');
  copyBtn.type = 'button';
  copyBtn.title = 'Copy trimmed output (Ctrl+Shift+C)';

  outputActions.append(expandAllBtn, formatSelect, downloadBtn, copyBtn);
  outputHeader.appendChild(outputActions);

  const outputViewer = el('div', 'output-viewer');
  outputViewer.setAttribute('aria-label', 'Collapsed stack trace output');

  const outputFooter = el('div', 'pane-footer');
  const outputFooterLeftWrap = el('span', 'footer-left-wrap');
  const outputFooterLeft = el('span', undefined, 'Click any collapsed block to inspect hidden frames');
  const unescapedPill = el('span', 'mini-pill hidden', 'Auto-unescaped JSON/\\n');
  outputFooterLeftWrap.append(outputFooterLeft, unescapedPill);
  const outputFooterRight = el('span');
  outputFooter.append(outputFooterLeftWrap, outputFooterRight);

  outputPane.append(outputHeader, outputViewer, outputFooter);
  workspace.append(inputPane, outputPane);

  // CLI Modal
  const modalBackdrop = el('div', 'modal-backdrop hidden');
  modalBackdrop.setAttribute('role', 'dialog');
  modalBackdrop.setAttribute('aria-modal', 'true');
  modalBackdrop.setAttribute('aria-labelledby', 'cli-modal-title');
  const modalCard = el('div', 'modal-card');
  const modalHeader = el('div', 'modal-header');
  const modalTitle = el('h2', undefined, 'Use strim in your terminal');
  modalTitle.id = 'cli-modal-title';
  const modalClose = el('button', 'btn btn-sm btn-ghost', 'Close');
  modalClose.type = 'button';
  modalHeader.append(modalTitle, modalClose);

  const makeSnippet = (cmd: string) => {
    const row = el('div', 'code-snippet');
    const code = el('code', undefined, cmd);
    const btn = el('button', 'btn btn-sm btn-ghost', 'Copy');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(cmd).catch(() => undefined);
      btn.textContent = 'Copied';
      window.setTimeout(() => {
        btn.textContent = 'Copy';
      }, 1400);
    });
    row.append(code, btn);
    return row;
  };

  modalCard.append(
    modalHeader,
    el('p', 'modal-note', 'Zero runtime dependencies. Shares the exact same core parser as this web app (npm link from source):'),
    makeSnippet('git clone https://github.com/Denowen/strim.git && cd strim && npm ci && npm run build && npm link'),
    makeSnippet('pbpaste | strim | pbcopy'),
    makeSnippet('strim server.log --root-first --format markdown --stats'),
    makeSnippet('strim app.log -p com.acme --mask-secrets'),
    el('p', 'modal-note', 'PowerShell: Get-Clipboard | strim | Set-Clipboard (npm package publish planned)'),
  );
  modalBackdrop.appendChild(modalCard);

  shell.append(topbar, metricsBar, secretBanner, controlsBar, workspace);
  root.append(shell, modalBackdrop);

  // Helpers
  const getExpandedCollapsedCount = (): number => {
    let count = 0;
    for (const line of lastResult.lines) {
      if (line.kind === 'collapsed' && state.expandedIds.has(line.id)) {
        count++;
      }
    }
    return count;
  };

  const getCopyLabel = (): string => {
    const expandedCount = getExpandedCollapsedCount();
    return expandedCount > 0 ? `Copy (+${expandedCount} expanded)` : 'Copy';
  };

  const buildOutputText = (): string => {
    if (getExpandedCollapsedCount() === 0) {
      return lastResult.output;
    }
    const expandedLines: string[] = [];
    for (const line of lastResult.lines) {
      if (line.kind === 'collapsed' && state.expandedIds.has(line.id)) {
        for (const frame of line.frames) {
          expandedLines.push(formatStackFrameText(frame, state.stripJarInfo));
        }
      } else {
        expandedLines.push(line.text);
      }
    }
    return formatTrimmedOutput(expandedLines.join('\n'), state.format);
  };

  const updateCopyButtonLabel = () => {
    if (!copyBtn.classList.contains('copied')) {
      copyBtn.textContent = getCopyLabel();
    }
  };

  const copyOutput = async () => {
    const text = buildOutputText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      document.body.removeChild(helper);
    }
    copyBtn.textContent = 'Copied!';
    copyBtn.classList.add('copied');
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.textContent = getCopyLabel();
    }, 1600);
  };

  const downloadOutput = () => {
    const text = buildOutputText();
    if (!text) return;
    const ext = state.format === 'markdown' ? 'md' : 'txt';
    const mime =
      state.format === 'markdown'
        ? 'text/markdown;charset=utf-8'
        : 'text/plain;charset=utf-8';
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stacktrace.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderCollapsedBlock = (line: RenderedCollapsedLine): DocumentFragment => {
    const frag = document.createDocumentFragment();
    const isExpanded = state.expandedIds.has(line.id);

    const btn = el('button', 'collapsed-row');
    btn.type = 'button';
    btn.dataset.collapsedId = line.id;
    btn.setAttribute('aria-expanded', String(isExpanded));

    const chevron = el('span', 'collapsed-chevron', '▸');
    btn.appendChild(chevron);
    btn.appendChild(document.createTextNode(line.text));

    btn.addEventListener('click', () => {
      if (state.expandedIds.has(line.id)) {
        state.expandedIds.delete(line.id);
      } else {
        state.expandedIds.add(line.id);
      }
      renderOutputOnly();
      const restored = outputViewer.querySelector<HTMLButtonElement>(
        `button.collapsed-row[data-collapsed-id="${line.id}"]`,
      );
      restored?.focus();
    });

    frag.appendChild(btn);

    if (isExpanded) {
      const box = el('div', 'expanded-frames');
      for (const f of line.frames) {
        box.appendChild(
          el('div', 'expanded-frame', formatStackFrameText(f, state.stripJarInfo)),
        );
      }
      frag.appendChild(box);
    }

    return frag;
  };

  const renderOutputOnly = () => {
    outputViewer.replaceChildren();

    if (!state.input.trim()) {
      const empty = el('div', 'empty-state');
      empty.append(
        el('strong', undefined, 'No stack trace yet'),
        el('span', undefined, 'Paste a Spring Boot, Reactor, Hibernate, or Kotlin error on the left — or pick a sample above.'),
      );
      outputViewer.appendChild(empty);
      expandAllBtn.disabled = true;
      downloadBtn.disabled = true;
      copyBtn.disabled = true;
      updateCopyButtonLabel();
      return;
    }

    downloadBtn.disabled = false;
    copyBtn.disabled = false;
    updateCopyButtonLabel();
    const collapsedLines = lastResult.lines.filter((l) => l.kind === 'collapsed');
    expandAllBtn.disabled = collapsedLines.length === 0;
    const allExpanded =
      collapsedLines.length > 0 && collapsedLines.every((l) => state.expandedIds.has(l.id));
    expandAllBtn.textContent = allExpanded ? 'Collapse All' : 'Expand All';

    if (state.format !== 'plain') {
      const fenceOpen =
        state.format === 'markdown' ? '```java' : state.format === 'slack' ? '```' : '{code:java}';
      outputViewer.appendChild(el('div', 'out-line out-omitted', fenceOpen));
    }

    for (const line of lastResult.lines) {
      switch (line.kind) {
        case 'text':
          outputViewer.appendChild(el('div', 'out-line out-text', line.text || ' '));
          break;
        case 'exception-header': {
          const classes = ['out-line', 'out-exc'];
          if (line.isRootCause) classes.push('root-cause');
          else if (line.isWrappedBy) classes.push('wrapped-by');
          if (line.isContinuation) classes.push('continuation');
          outputViewer.appendChild(el('div', classes.join(' '), line.text));
          break;
        }
        case 'frame': {
          const row = el(
            'div',
            `out-line ${
              line.frameKind === 'app'
                ? 'out-frame-app'
                : line.frameKind === 'boundary'
                  ? 'out-frame-boundary'
                  : 'out-frame-fw'
            }`,
          );
          if (line.boundaryLabel) {
            row.appendChild(el('span', 'boundary-badge', line.boundaryLabel));
          }
          row.appendChild(document.createTextNode(line.text));
          outputViewer.appendChild(row);
          break;
        }
        case 'collapsed':
          outputViewer.appendChild(renderCollapsedBlock(line));
          break;
        case 'omitted':
          outputViewer.appendChild(el('div', 'out-line out-omitted', line.text));
          break;
        case 'reactor-checkpoint':
          outputViewer.appendChild(el('div', 'out-line out-reactor', line.text));
          break;
      }
    }

    if (state.format !== 'plain') {
      const fenceClose = state.format === 'jira' ? '{code}' : '```';
      outputViewer.appendChild(el('div', 'out-line out-omitted', fenceClose));
    }
  };

  const render = () => {
    const appPackages = state.appPackagesRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    lastResult = trimStackTrace(state.input, {
      appPackages: appPackages.length > 0 ? appPackages : undefined,
      rootCauseFirst: state.rootCauseFirst,
      keepCriticalBoundaries: state.keepCriticalBoundaries,
      stripJarInfo: state.stripJarInfo,
      maskSecrets: state.maskSecrets,
      format: state.format,
    });

    // Update metrics
    const { stats, secrets } = lastResult;
    mLinesVal.replaceChildren(
      document.createTextNode(`${stats.originalLines} → ${stats.trimmedLines}`),
    );
    if (stats.lineSavingsPct > 0) {
      mLinesVal.appendChild(el('span', 'metric-pill', `-${stats.lineSavingsPct}%`));
    }

    mTokensVal.replaceChildren(
      document.createTextNode(`~${stats.originalTokens} → ~${stats.trimmedTokens}`),
    );
    if (stats.tokenSavingsPct > 0) {
      mTokensVal.appendChild(el('span', 'metric-pill', `-${stats.tokenSavingsPct}%`));
    }

    mSizeVal.replaceChildren(
      document.createTextNode(`${formatBytes(stats.originalChars)} → ${formatBytes(stats.trimmedChars)}`),
    );
    if (stats.charSavingsPct > 0) {
      mSizeVal.appendChild(el('span', 'metric-pill neutral', `-${stats.charSavingsPct}%`));
    }

    mHiddenVal.replaceChildren(document.createTextNode(`${stats.hiddenFrames}`));
    if (stats.collapsedBlocks > 0) {
      const label = stats.collapsedBlocks === 1 ? '1 block' : `${stats.collapsedBlocks} blocks`;
      mHiddenVal.appendChild(el('span', 'metric-pill neutral', label));
    }

    // Secret warning banner
    if (secrets.length > 0 && !state.maskSecrets) {
      const types = [...new Set(secrets.map((s) => s.label))].join(', ');
      secretBannerInfo.replaceChildren(
        el('strong', undefined, `Warning: ${secrets.length} potential secret${secrets.length === 1 ? '' : 's'} detected`),
        el('span', undefined, `(${types}) — do not paste unmasked into public issues or AI chats.`),
      );
      secretBanner.classList.remove('hidden');
    } else {
      secretBanner.classList.add('hidden');
    }

    // Detected package chips
    detectedChips.replaceChildren();
    const activeNormalized = new Set(
      appPackages.map((p) => p.replace(/\.\*$/, '').replace(/\*$/, '').replace(/\.+$/, '')),
    );
    for (const pkg of lastResult.detectedPackages.slice(0, 4)) {
      const isSelected = activeNormalized.has(pkg);
      const chip = el('button', `chip${isSelected ? ' active' : ''}`, pkg);
      chip.type = 'button';
      chip.title = isSelected ? 'Remove package filter' : 'Focus on this package';
      chip.addEventListener('click', () => {
        if (isSelected) {
          const next = [...activeNormalized].filter((p) => p !== pkg);
          state.appPackagesRaw = next.join(', ');
        } else {
          state.appPackagesRaw = appPackages.length > 0 ? `${state.appPackagesRaw}, ${pkg}` : pkg;
        }
        pkgInput.value = state.appPackagesRaw;
        savePrefs(state);
        render();
      });
      detectedChips.appendChild(chip);
    }

    // Toggles
    togglesGroup.replaceChildren(
      makeToggleChip('Root Cause First', state.rootCauseFirst, (v) => {
        state.rootCauseFirst = v;
        savePrefs(state);
        render();
      }),
      makeToggleChip('Keep Critical Boundaries', state.keepCriticalBoundaries, (v) => {
        state.keepCriticalBoundaries = v;
        savePrefs(state);
        render();
      }),
      makeToggleChip('Strip JAR info', state.stripJarInfo, (v) => {
        state.stripJarInfo = v;
        savePrefs(state);
        render();
      }),
      makeToggleChip(
        'Mask Secrets',
        state.maskSecrets,
        (v) => {
          state.maskSecrets = v;
          render();
        },
        secrets.length > 0 && !state.maskSecrets ? 'warn-active' : undefined,
        secrets.length > 0 ? String(secrets.length) : undefined,
      ),
    );

    // Active sample highlight
    for (const [id, btn] of sampleButtons.entries()) {
      btn.classList.toggle('active', state.activeSampleId === id);
    }

    // Format buttons
    for (const [id, btn] of formatButtons.entries()) {
      btn.classList.toggle('active', state.format === id);
    }

    // Footers
    unescapedPill.classList.toggle('hidden', !lastResult.wasUnescaped);
    inputFooterRight.textContent = `${stats.originalLines} lines · ${stats.totalFrames} frames`;
    outputFooterRight.textContent = `${stats.appFrames} app · ${stats.boundaryFrames} boundary · ${stats.hiddenFrames} hidden`;

    renderOutputOnly();
  };

  // Event listeners
  textarea.addEventListener('input', () => {
    state.input = textarea.value;
    state.activeSampleId = null;
    state.expandedIds.clear();
    render();
  });

  pkgInput.addEventListener('input', () => {
    state.appPackagesRaw = pkgInput.value;
    savePrefs(state);
    render();
  });

  pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        state.input = text;
        state.activeSampleId = null;
        state.expandedIds.clear();
        textarea.value = text;
        render();
      }
    } catch {
      textarea.focus();
    }
  });

  clearBtn.addEventListener('click', () => {
    state.input = '';
    state.activeSampleId = null;
    state.expandedIds.clear();
    textarea.value = '';
    render();
    textarea.focus();
  });

  maskNowBtn.addEventListener('click', () => {
    state.maskSecrets = true;
    render();
  });

  expandAllBtn.addEventListener('click', () => {
    const collapsed = lastResult.lines.filter((l) => l.kind === 'collapsed');
    const allExpanded =
      collapsed.length > 0 && collapsed.every((l) => state.expandedIds.has(l.id));
    if (allExpanded) {
      state.expandedIds.clear();
    } else {
      for (const c of collapsed) state.expandedIds.add(c.id);
    }
    renderOutputOnly();
  });

  downloadBtn.addEventListener('click', () => {
    downloadOutput();
  });

  copyBtn.addEventListener('click', () => {
    void copyOutput();
  });

  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    themeBtn.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch {
      // ignore
    }
  });

  cliBtn.addEventListener('click', () => {
    state.cliModalOpen = true;
    modalBackdrop.classList.remove('hidden');
    modalClose.focus();
  });

  const closeModal = () => {
    state.cliModalOpen = false;
    modalBackdrop.classList.add('hidden');
    cliBtn.focus();
  };

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.cliModalOpen) {
      closeModal();
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      void copyOutput();
    }
  });

  // Drag & drop .log / .txt files onto input pane
  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    inputPane.classList.add('drag-over');
  };
  const onDragLeave = () => {
    inputPane.classList.remove('drag-over');
  };
  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    inputPane.classList.remove('drag-over');
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const text = await file.text();
    state.input = text;
    state.activeSampleId = null;
    state.expandedIds.clear();
    textarea.value = text;
    render();
  };

  inputPane.addEventListener('dragover', onDragOver);
  inputPane.addEventListener('dragleave', onDragLeave);
  inputPane.addEventListener('drop', (e) => {
    void onDrop(e);
  });

  render();
}
