import { describe, expect, it } from 'vitest';
import { maybeUnescapeStackTrace, parseStackTrace } from '../src/core';

describe('parseStackTrace', () => {
  it('returns empty result for empty input', () => {
    const parsed = parseStackTrace('');
    expect(parsed.hasStackTrace).toBe(false);
    expect(parsed.segments).toEqual([]);
  });

  it('preserves plain non-stack-trace text untouched', () => {
    const input = 'INFO Server started on port 8080\nINFO Health check OK';
    const parsed = parseStackTrace(input);
    expect(parsed.hasStackTrace).toBe(false);
    expect(parsed.segments).toHaveLength(1);
    expect(parsed.segments[0]).toEqual({
      kind: 'text',
      lines: ['INFO Server started on port 8080', 'INFO Health check OK'],
    });
  });

  it('parses Java 9+ module prefixes, CGLIB proxies, lambdas, and Logback jar info', () => {
    const input = [
      'java.lang.RuntimeException: boom',
      '\tat app//com.acme.orders.OrderService$$SpringCGLIB$$0.placeOrder(<generated>) ~[classes/:na]',
      '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103) ~[na:na]',
      '\tat my.mod@1.2.3/com.acme.util.Helper.lambda$run$0(Helper.java:19) [app.jar:1.2.3]',
    ].join('\n');

    const parsed = parseStackTrace(input);
    expect(parsed.hasStackTrace).toBe(true);
    const chain = parsed.segments[0];
    expect(chain.kind).toBe('chain');
    if (chain.kind !== 'chain') return;

    const frames = chain.blocks[0].entries;
    expect(frames).toHaveLength(3);
    expect(frames[0]).toMatchObject({
      kind: 'frame',
      module: 'app',
      className: 'com.acme.orders.OrderService$$SpringCGLIB$$0',
      methodName: 'placeOrder',
      source: '<generated>',
      jarInfo: '~[classes/:na]',
    });
    expect(frames[1]).toMatchObject({
      kind: 'frame',
      module: 'java.base',
      className: 'jdk.internal.reflect.DirectMethodHandleAccessor',
      methodName: 'invoke',
      jarInfo: '~[na:na]',
    });
    expect(frames[2]).toMatchObject({
      kind: 'frame',
      module: 'my.mod@1.2.3',
      className: 'com.acme.util.Helper',
      methodName: 'lambda$run$0',
      jarInfo: '[app.jar:1.2.3]',
    });
  });

  it('parses multi-level Caused by, Suppressed, and omitted markers', () => {
    const input = [
      'org.springframework.dao.DataAccessException: top',
      '\tat com.acme.Repo.save(Repo.java:10)',
      '\tSuppressed: java.io.IOException: close failed',
      '\t\tat com.acme.Stream.close(Stream.java:20)',
      '\t\t... 14 more',
      'Caused by: java.sql.SQLException: constraint violation',
      '\tat org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)',
      '\t... 22 common frames omitted',
    ].join('\n');

    const parsed = parseStackTrace(input);
    const chain = parsed.segments[0];
    expect(chain.kind).toBe('chain');
    if (chain.kind !== 'chain') return;

    expect(chain.blocks.map((b) => b.relation)).toEqual([
      'root',
      'suppressed',
      'caused-by',
    ]);
    expect(chain.blocks[1].depth).toBeGreaterThan(chain.blocks[0].depth);
    expect(chain.blocks[1].entries[1]).toMatchObject({ kind: 'omitted', count: 14 });
    expect(chain.blocks[2].entries[1]).toMatchObject({ kind: 'omitted', count: 22 });
  });

  it('keeps multiline exception messages and timestamped log headers intact', () => {
    const input = [
      '2026-12-30T19:42:10.123+03:00 ERROR 1234 --- [svc] [nio-8080-exec-1] c.a.Controller : failed',
      'org.springframework.dao.DataIntegrityViolationException: could not execute statement',
      '  SQL: insert into orders (id) values (?)',
      '  Detail: Key (id)=(1) already exists.',
      '\tat com.acme.OrderService.create(OrderService.java:42)',
      '2026-12-30T19:42:11.000+03:00 INFO 1234 --- [svc] [health] Health : ok',
    ].join('\n');

    const parsed = parseStackTrace(input);
    expect(parsed.segments.map((s) => s.kind)).toEqual(['text', 'chain', 'text']);
    const chain = parsed.segments[1];
    if (chain.kind !== 'chain') return;
    expect(chain.blocks[0].headerLines).toHaveLength(3);
    expect(chain.blocks[0].headerLines[2]).toContain('Detail: Key (id)=(1)');
  });

  it('parses Reactor OnAssemblyException and |_ operator checkpoints', () => {
    const input = [
      'reactor.core.Exceptions$ReactiveException: timeout',
      '\tat reactor.core.Exceptions.propagate(Exceptions.java:410)',
      '\tSuppressed: reactor.core.publisher.FluxOnAssembly$OnAssemblyException:',
      'Error has been observed at the following site(s):',
      '\t*__checkpoint ⇢ HTTP POST "/checkout"',
      '\t|_ Mono.flatMap ⇢ at com.acme.Client.call(Client.java:15)',
      'Original Stack Trace:',
      '\t\tat com.acme.Service.run(Service.java:20)',
    ].join('\n');

    const parsed = parseStackTrace(input);
    const chain = parsed.segments[0];
    if (chain.kind !== 'chain') return;

    const suppressed = chain.blocks[1];
    expect(suppressed.relation).toBe('suppressed');
    const checkpoints = suppressed.entries.filter((e) => e.kind === 'reactor-checkpoint');
    expect(checkpoints.length).toBeGreaterThanOrEqual(4);
    expect(suppressed.entries.some((e) => e.kind === 'frame')).toBe(true);
  });

  it('splits multiple stack traces interleaved with log lines', () => {
    const input = [
      'java.lang.IllegalStateException: first',
      '\tat com.acme.A.one(A.java:1)',
      '2026-12-30T10:00:01Z WARN retrying request',
      'java.lang.NullPointerException: second',
      '\tat com.acme.B.two(B.java:2)',
    ].join('\n');

    const parsed = parseStackTrace(input);
    expect(parsed.segments.map((s) => s.kind)).toEqual(['chain', 'text', 'chain']);
  });

  it('parses Exception in thread headers as root exception blocks', () => {
    const input = [
      'Exception in thread "main" java.lang.NullPointerException: boom',
      '\tat com.acme.App.main(App.java:10)',
      'Caused by: java.lang.IllegalStateException: inner',
      '\tat com.acme.Db.init(Db.java:5)',
    ].join('\n');

    const parsed = parseStackTrace(input);
    expect(parsed.segments).toHaveLength(1);
    const seg = parsed.segments[0];
    expect(seg.kind).toBe('chain');
    if (seg.kind !== 'chain') return;
    expect(seg.blocks).toHaveLength(2);
    expect(seg.blocks[0].exceptionClass).toBe('java.lang.NullPointerException');
    expect(seg.blocks[0].message).toBe('boom');
    expect(seg.blocks[0].headerLines[0]).toBe(
      'Exception in thread "main" java.lang.NullPointerException: boom',
    );
  });

  it('parses Java 9+ classloader/module@version/ frame prefixes', () => {
    const input = [
      'java.sql.SQLException: connection failed',
      '\tat com.acme.Db.connect(Db.java:20)',
      '\tat platform/java.sql@21.0.2/java.sql.DriverManager.getConnection(DriverManager.java:253)',
      '\tat java.base/java.lang.Thread.run(Thread.java:1583)',
    ].join('\n');

    const parsed = parseStackTrace(input);
    const seg = parsed.segments[0];
    expect(seg.kind).toBe('chain');
    if (seg.kind !== 'chain') return;
    expect(seg.blocks[0].entries).toHaveLength(3);
    expect(seg.blocks[0].entries[1]).toMatchObject({
      kind: 'frame',
      module: 'platform/java.sql@21.0.2',
      className: 'java.sql.DriverManager',
      methodName: 'getConnection',
    });
  });

  it('parses Kotlin spaced/backtick test method names', () => {
    const input = [
      'java.lang.AssertionError: fail',
      '\tat com.acme.OrderTest.should reject duplicate order(OrderTest.kt:24)',
      '\tat org.junit.jupiter.api.Assertions.fail(Assertions.java:100)',
    ].join('\n');

    const parsed = parseStackTrace(input);
    const seg = parsed.segments[0];
    expect(seg.kind).toBe('chain');
    if (seg.kind !== 'chain') return;
    expect(seg.blocks[0].entries[0]).toMatchObject({
      kind: 'frame',
      className: 'com.acme.OrderTest',
      methodName: 'should reject duplicate order',
      source: 'OrderTest.kt:24',
    });
  });
});

describe('maybeUnescapeStackTrace', () => {
  it('unescapes raw escaped stack traces, JSON strings, and JSON log objects', () => {
    const rawEscaped =
      'java.lang.RuntimeException: boom\\n\\tat com.acme.App.run(App.java:10)\\n\\tat java.base/java.lang.Thread.run(Thread.java:1583)';
    const r1 = maybeUnescapeStackTrace(rawEscaped);
    expect(r1.unescaped).toBe(true);
    expect(r1.text).toContain('\n\tat com.acme.App.run(App.java:10)');

    const jsonString = JSON.stringify(
      'java.lang.RuntimeException: boom\n\tat com.acme.App.run(App.java:10)\n\tat java.base/java.lang.Thread.run(Thread.java:1583)',
    );
    const r2 = maybeUnescapeStackTrace(jsonString);
    expect(r2.unescaped).toBe(true);
    expect(r2.text.startsWith('java.lang.RuntimeException: boom')).toBe(true);

    const jsonObj = JSON.stringify({
      timestamp: '2026-12-30T10:00:00Z',
      level: 'ERROR',
      message: 'request failed',
      stack_trace:
        'java.lang.IllegalStateException: bad\n\tat com.acme.Svc.go(Svc.java:12)\n\tat java.base/java.lang.Thread.run(Thread.java:1583)',
    });
    const r3 = maybeUnescapeStackTrace(jsonObj);
    expect(r3.unescaped).toBe(true);
    expect(r3.text).toContain('2026-12-30T10:00:00Z ERROR request failed');
    expect(r3.text).toContain('java.lang.IllegalStateException: bad');
  });

  it('leaves normal multiline traces untouched', () => {
    const normal = 'java.lang.RuntimeException: ok\n\tat com.acme.A.b(A.java:1)';
    expect(maybeUnescapeStackTrace(normal)).toEqual({
      text: normal,
      unescaped: false,
    });
  });
});
