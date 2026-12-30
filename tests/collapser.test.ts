import { describe, expect, it } from 'vitest';
import {
  detectAppPackages,
  parseStackTrace,
  trimStackTrace,
} from '../src/core';

describe('detectAppPackages', () => {
  it('auto-detects application package prefix ignoring framework packages', () => {
    const trace = [
      'java.lang.RuntimeException: fail',
      '\tat com.acme.orders.service.OrderService.create(OrderService.java:10)',
      '\tat com.acme.orders.api.OrderController.post(OrderController.java:20)',
      '\tat org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1088)',
      '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    ].join('\n');

    expect(detectAppPackages(parseStackTrace(trace))).toEqual(['com.acme.orders']);
  });

  it('handles country-code second-level domains like tr.com.acme', () => {
    const trace = [
      'java.lang.RuntimeException: fail',
      '\tat tr.com.acme.billing.Service.run(Service.java:12)',
      '\tat tr.com.acme.api.Controller.get(Controller.java:22)',
      '\tat java.base/java.lang.Thread.run(Thread.java:1583)',
    ].join('\n');

    expect(detectAppPackages(parseStackTrace(trace))).toEqual(['tr.com.acme']);
  });
});

describe('trimStackTrace', () => {
  it('collapses consecutive Spring/Tomcat/Hibernate/JDK frames with package hints', () => {
    const trace = [
      'org.springframework.dao.DataAccessException: err',
      '\tat com.acme.orders.OrderService.save(OrderService.java:42)',
      '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
      '\tat org.springframework.aop.framework.CglibAopProxy.intercept(CglibAopProxy.java:727)',
      '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
      '\tat org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1190)',
      '\tat java.base/java.lang.Thread.run(Thread.java:1583)',
    ].join('\n');

    const result = trimStackTrace(trace);
    expect(result.stats.appFrames).toBe(1);
    expect(result.stats.hiddenFrames).toBe(5);
    expect(result.plainOutput).toContain('com.acme.orders.OrderService.save');
    expect(result.plainOutput).toContain('[... 5 framework frames hidden (org.springframework.aop, java.lang) ...]');
  });

  it('supports omitting package hints when includePackageHints is false', () => {
    const trace = [
      'java.lang.RuntimeException: err',
      '\tat org.hibernate.internal.SessionImpl.flush(SessionImpl.java:1415)',
      '\tat org.hibernate.internal.SessionImpl.doFlush(SessionImpl.java:1429)',
      '\tat com.acme.Repo.save(Repo.java:10)',
    ].join('\n');

    const result = trimStackTrace(trace, { includePackageHints: false });
    expect(result.plainOutput).toContain('[... 2 framework frames hidden ...]');
    expect(result.plainOutput).not.toContain('org.hibernate');
  });

  it('respects minCollapse threshold', () => {
    const trace = [
      'java.lang.RuntimeException: err',
      '\tat org.hibernate.internal.SessionImpl.flush(SessionImpl.java:1415)',
      '\tat org.hibernate.internal.SessionImpl.doFlush(SessionImpl.java:1429)',
      '\tat com.acme.Repo.save(Repo.java:10)',
    ].join('\n');

    const result = trimStackTrace(trace, { minCollapse: 3 });
    expect(result.stats.hiddenFrames).toBe(0);
    expect(result.plainOutput).not.toContain('framework frames hidden');
  });

  it('respects explicit appPackages and collapses other non-framework packages', () => {
    const trace = [
      'java.lang.RuntimeException: err',
      '\tat com.acme.core.Service.handle(Service.java:10)',
      '\tat com.vendor.sdk.Client.send(Client.java:20)',
      '\tat com.vendor.sdk.Transport.write(Transport.java:30)',
    ].join('\n');

    const result = trimStackTrace(trace, { appPackages: ['com.acme.*'] });
    expect(result.effectivePackages).toEqual(['com.acme']);
    expect(result.stats.appFrames).toBe(1);
    expect(result.stats.hiddenFrames).toBe(2);
    expect(result.plainOutput).toContain('[... 2 framework frames hidden (com.vendor) ...]');
  });

  it('preserves and deduplicates critical boundaries by default, hides them when disabled', () => {
    const trace = [
      'java.lang.RuntimeException: err',
      '\tat com.acme.Service.run(Service.java:10)',
      '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
      '\tat org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:380)',
      '\tat org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)',
      '\tat org.springframework.aop.framework.CglibAopProxy.intercept(CglibAopProxy.java:727)',
      '\tat com.acme.Controller.call(Controller.java:20)',
    ].join('\n');

    const withBoundaries = trimStackTrace(trace, {
      keepCriticalBoundaries: true,
      minCollapse: 1,
    });
    expect(withBoundaries.stats.boundaryFrames).toBe(1);
    expect(withBoundaries.plainOutput).toContain('TransactionAspectSupport.invokeWithinTransaction');
    expect(withBoundaries.plainOutput).not.toContain('TransactionInterceptor.invoke');

    const withoutBoundaries = trimStackTrace(trace, {
      keepCriticalBoundaries: false,
      minCollapse: 1,
    });
    expect(withoutBoundaries.stats.boundaryFrames).toBe(0);
    expect(withoutBoundaries.plainOutput).not.toContain('TransactionAspectSupport');
  });

  it('reorders Caused by chains when rootCauseFirst is true and keeps Suppressed attached', () => {
    const trace = [
      'org.springframework.dao.DataAccessException: outer wrapper',
      '\tat com.acme.Controller.post(Controller.java:12)',
      '\tSuppressed: java.io.IOException: outer suppressed',
      '\t\tat com.acme.Audit.close(Audit.java:5)',
      'Caused by: org.postgresql.util.PSQLException: duplicate key',
      '\tat org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)',
      '\tat org.postgresql.jdbc.PgStatement.execute(PgStatement.java:434)',
    ].join('\n');

    const result = trimStackTrace(trace, { rootCauseFirst: true });
    const lines = result.plainOutput.split('\n');
    expect(lines[0]).toBe('[ROOT CAUSE] org.postgresql.util.PSQLException: duplicate key');
    const wrappedIdx = lines.findIndex((l) => l.startsWith('Wrapped by:'));
    const suppressedIdx = lines.findIndex((l) => l.includes('Suppressed: java.io.IOException'));
    expect(wrappedIdx).toBeGreaterThan(0);
    expect(suppressedIdx).toBeGreaterThan(wrappedIdx);
  });

  it('collapses Kotlin coroutines, Quarkus, Micronaut, Netty, Reactor, and JUnit frames', () => {
    const trace = [
      'java.lang.IllegalStateException: fail',
      '\tat com.acme.App.run(App.kt:9)',
      '\tat kotlin.coroutines.jvm.internal.BaseContinuationImpl.resumeWith(ContinuationImpl.kt:33)',
      '\tat kotlinx.coroutines.DispatchedTask.run(DispatchedTask.kt:104)',
      '\tat io.quarkus.runtime.Quarkus.run(Quarkus.java:71)',
      '\tat io.micronaut.http.server.netty.NettyHttpServer.start(NettyHttpServer.java:1)',
      '\tat io.netty.channel.DefaultChannelPipeline.fireChannelRead(DefaultChannelPipeline.java:919)',
      '\tat reactor.core.publisher.Mono.block(Mono.java:1779)',
      '\tat org.junit.jupiter.api.Assertions.fail(Assertions.java:100)',
      '\tat org.mockito.Mockito.verify(Mockito.java:200)',
    ].join('\n');

    const result = trimStackTrace(trace);
    expect(result.stats.appFrames).toBe(1);
    expect(result.stats.hiddenFrames).toBe(8);
  });

  it('strips Logback jar metadata when stripJarInfo is true', () => {
    const trace = [
      'java.lang.RuntimeException: err',
      '\tat com.acme.Service.go(Service.java:14) ~[classes/:na]',
      '\tat java.base/java.lang.Thread.run(Thread.java:1583) ~[na:na]',
    ].join('\n');

    const kept = trimStackTrace(trace, { stripJarInfo: false });
    expect(kept.plainOutput).toContain('~[classes/:na]');

    const stripped = trimStackTrace(trace, { stripJarInfo: true });
    expect(stripped.plainOutput).not.toContain('~[classes/:na]');
  });

  it('wraps output correctly for markdown, slack, and jira formats', () => {
    const trace = 'java.lang.RuntimeException: err\n\tat com.acme.A.b(A.java:1)';
    expect(trimStackTrace(trace, { format: 'plain' }).output).toBe(trace);
    expect(trimStackTrace(trace, { format: 'markdown' }).output).toBe(`\`\`\`java\n${trace}\n\`\`\``);
    expect(trimStackTrace(trace, { format: 'slack' }).output).toBe(`\`\`\`\n${trace}\n\`\`\``);
    expect(trimStackTrace(trace, { format: 'jira' }).output).toBe(`{code:java}\n${trace}\n{code}`);
  });

  it('reorders Exception in thread "main" correctly under rootCauseFirst', () => {
    const trace = [
      'Exception in thread "main" java.lang.NullPointerException: boom',
      '\tat com.acme.App.main(App.java:10)',
      'Caused by: java.lang.IllegalStateException: real root',
      '\tat com.acme.Db.init(Db.java:5)',
    ].join('\n');

    const result = trimStackTrace(trace, { rootCauseFirst: true });
    const lines = result.plainOutput.split('\n');
    expect(lines[0]).toBe('[ROOT CAUSE] java.lang.IllegalStateException: real root');
    expect(lines[2]).toBe(
      'Wrapped by: Exception in thread "main" java.lang.NullPointerException: boom',
    );
  });

  it('keeps indented Caused by inside Suppressed attached to its owning exception', () => {
    const trace = [
      'java.lang.RuntimeException: outer',
      '\tat com.acme.A.a(A.java:1)',
      '\tSuppressed: java.io.IOException: sup',
      '\t\tat com.acme.B.b(B.java:2)',
      '\tCaused by: java.net.SocketException: sup-cause',
      '\t\tat com.acme.C.c(C.java:3)',
      'Caused by: java.lang.IllegalArgumentException: real-root',
      '\tat com.acme.D.d(D.java:4)',
    ].join('\n');

    const result = trimStackTrace(trace, { rootCauseFirst: true });
    const lines = result.plainOutput.split('\n');
    expect(lines[0]).toBe('[ROOT CAUSE] java.lang.IllegalArgumentException: real-root');
    const wrappedOuterIdx = lines.findIndex((l) =>
      l.startsWith('Wrapped by: java.lang.RuntimeException: outer'),
    );
    const suppressedIdx = lines.findIndex((l) => l.includes('Suppressed: java.io.IOException'));
    const supCauseIdx = lines.findIndex((l) => l.includes('Caused by: java.net.SocketException'));
    expect(wrappedOuterIdx).toBeGreaterThan(0);
    expect(suppressedIdx).toBeGreaterThan(wrappedOuterIdx);
    expect(supCauseIdx).toBeGreaterThan(suppressedIdx);
    expect(result.plainOutput).not.toContain('Wrapped by: java.net.SocketException');
  });

  it('collapses Java 9+ classloader/module@version and extended Spring Boot 3 framework prefixes', () => {
    const trace = [
      'java.lang.RuntimeException: fail',
      '\tat com.acme.OrderClient.call(OrderClient.java:15)',
      '\tat platform/java.sql@21.0.2/java.sql.DriverManager.getConnection(DriverManager.java:253)',
      '\tat io.r2dbc.postgresql.PostgresqlConnection.createStatement(PostgresqlConnection.java:1)',
      '\tat io.lettuce.core.RedisClient.connect(RedisClient.java:1)',
      '\tat feign.SynchronousMethodHandler.invoke(SynchronousMethodHandler.java:1)',
      '\tat io.github.resilience4j.retry.Retry.executeSupplier(Retry.java:1)',
      '\tat okhttp3.internal.connection.RealCall.execute(RealCall.java:1)',
    ].join('\n');

    const result = trimStackTrace(trace);
    expect(result.stats.appFrames).toBe(1);
    expect(result.stats.hiddenFrames).toBe(6);
  });

  it('auto-unescapes JSON-escaped stack traces unless autoUnescape is false', () => {
    const escaped =
      'java.lang.RuntimeException: boom\\n\\tat com.acme.Svc.go(Svc.java:1)\\n\\tat java.base/java.lang.Thread.run(Thread.java:1583)\\n\\tat java.base/java.lang.Thread.start(Thread.java:1553)';

    const auto = trimStackTrace(escaped);
    expect(auto.wasUnescaped).toBe(true);
    expect(auto.hasStackTrace).toBe(true);
    expect(auto.stats.hiddenFrames).toBe(2);

    const disabled = trimStackTrace(escaped, { autoUnescape: false });
    expect(disabled.wasUnescaped).toBe(false);
    expect(disabled.hasStackTrace).toBe(false);
  });
});
