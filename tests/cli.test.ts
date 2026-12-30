import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CLI_VERSION, isSameEntryFile, runCli } from '../src/cli';
import type { CliIO } from '../src/cli';

function createMockIO(opts: {
  stdin?: string;
  files?: Record<string, string>;
  isTTY?: boolean;
}) {
  let stdout = '';
  let stderr = '';
  const io: CliIO = {
    stdin: async () => opts.stdin ?? '',
    readFile: async (path) => {
      if (opts.files && path in opts.files) return opts.files[path];
      throw new Error('ENOENT: no such file');
    },
    stdout: (text) => {
      stdout += text;
    },
    stderr: (text) => {
      stderr += text;
    },
    isTTY: opts.isTTY ?? false,
  };
  return { io, getStdout: () => stdout, getStderr: () => stderr };
}

const SAMPLE_TRACE = [
  'org.springframework.dao.DataAccessException: wrapper',
  '\tat com.acme.orders.OrderService.save(OrderService.java:42)',
  '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
  '\tat org.springframework.aop.framework.CglibAopProxy.intercept(CglibAopProxy.java:727)',
  '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
  'Caused by: org.postgresql.util.PSQLException: duplicate key',
  '\tat org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)',
  '\tat org.postgresql.jdbc.PgStatement.execute(PgStatement.java:434)',
].join('\n');

describe('strim CLI', () => {
  it('prints help text with --help and when run on interactive TTY with no file', async () => {
    const m1 = createMockIO({ isTTY: true });
    expect(await runCli(['--help'], m1.io)).toBe(0);
    expect(m1.getStdout()).toContain('Usage:');

    const m2 = createMockIO({ isTTY: true });
    expect(await runCli([], m2.io)).toBe(0);
    expect(m2.getStdout()).toContain('pbpaste | strim');
  });

  it('prints version with --version', async () => {
    const m = createMockIO({});
    expect(await runCli(['--version'], m.io)).toBe(0);
    expect(m.getStdout().trim()).toBe(CLI_VERSION);
  });

  it('reads piped stdin, applies --root-first and --format markdown, prints --stats to stderr', async () => {
    const m = createMockIO({ stdin: SAMPLE_TRACE });
    const code = await runCli(['--root-first', '--format', 'markdown', '--stats'], m.io);
    expect(code).toBe(0);
    expect(m.getStdout()).toContain('```java');
    expect(m.getStdout()).toContain('[ROOT CAUSE] org.postgresql.util.PSQLException');
    expect(m.getStdout()).toContain('framework frames hidden');
    expect(m.getStderr()).toContain('tokens');
    expect(m.getStderr()).toContain('com.acme.orders');
  });

  it('reads from file path, applies -p and --mask-secrets, warns if unmasked', async () => {
    const secretTrace = `${SAMPLE_TRACE}\npassword=mySuperSecret123`;
    const mWarn = createMockIO({ files: { 'err.log': secretTrace } });
    expect(await runCli(['err.log'], mWarn.io)).toBe(0);
    expect(mWarn.getStderr()).toContain('warning: detected 1 potential secret');

    const mMask = createMockIO({ files: { 'err.log': secretTrace } });
    expect(await runCli(['err.log', '-p', 'com.acme', '-m'], mMask.io)).toBe(0);
    expect(mMask.getStdout()).not.toContain('mySuperSecret123');
    expect(mMask.getStdout()).toContain('[REDACTED]');
    expect(mMask.getStderr()).not.toContain('warning:');
  });

  it('returns exit code 1 on invalid flags or missing files', async () => {
    const m1 = createMockIO({});
    expect(await runCli(['--unknown'], m1.io)).toBe(1);
    expect(m1.getStderr()).toContain('Unknown option');

    const m2 = createMockIO({});
    expect(await runCli(['missing.log'], m2.io)).toBe(1);
    expect(m2.getStderr()).toContain('failed to read');
  });

  it('respects --no-unescape flag', async () => {
    const escaped =
      'java.lang.RuntimeException: boom\\n\\tat com.acme.App.run(App.java:1)\\n\\tat java.base/java.lang.Thread.run(Thread.java:1583)';
    const mAuto = createMockIO({ stdin: escaped });
    expect(await runCli([], mAuto.io)).toBe(0);
    expect(mAuto.getStdout()).toContain('\n\tat com.acme.App.run(App.java:1)');

    const mDisabled = createMockIO({ stdin: escaped });
    expect(await runCli(['--no-unescape'], mDisabled.io)).toBe(0);
    expect(mDisabled.getStdout()).toContain('\\n\\tat com.acme.App.run');
  });

  it('resolves symlinks and path casing in isSameEntryFile', () => {
    const dir = mkdtempSync(join(tmpdir(), 'strim-cli-test-'));
    try {
      const target = join(dir, 'cli.js');
      writeFileSync(target, '#!/usr/bin/env node\n', 'utf8');
      const moduleUrl = pathToFileURL(target).href;

      expect(isSameEntryFile(moduleUrl, target)).toBe(true);
      expect(isSameEntryFile(moduleUrl, join(dir, 'other.js'))).toBe(false);
      expect(isSameEntryFile(moduleUrl, undefined)).toBe(false);

      const link = join(dir, 'strim-bin');
      try {
        symlinkSync(target, link);
        expect(isSameEntryFile(moduleUrl, link)).toBe(true);
      } catch (err) {
        // Windows without Developer Mode may reject file symlinks with EPERM;
        // verify case/normalization fallback in that environment.
        const code = (err as NodeJS.ErrnoException).code;
        if (code === 'EPERM' && process.platform === 'win32') {
          expect(isSameEntryFile(moduleUrl, target.toUpperCase())).toBe(true);
        } else {
          throw err;
        }
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('executes bundled dist/cli.js end-to-end when built', () => {
    const binPath = resolve('dist/cli.js');
    if (!existsSync(binPath)) return;

    const proc = spawnSync(process.execPath, [binPath, '--root-first', '--stats'], {
      input: SAMPLE_TRACE,
      encoding: 'utf8',
    });
    expect(proc.status).toBe(0);
    expect(proc.stdout).toContain('[ROOT CAUSE] org.postgresql.util.PSQLException');
    expect(proc.stderr).toContain('tokens');
  });
});
