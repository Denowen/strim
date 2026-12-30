/**
 * Well-known JVM, Spring, Servlet, Reactive, Kotlin, ORM, Messaging, and
 * testing package prefixes considered framework noise by default.
 */
export const FRAMEWORK_PREFIXES: readonly string[] = [
  // JDK / JVM / Jakarta
  'java.',
  'javax.',
  'jakarta.',
  'jdk.',
  'sun.',
  'com.sun.',
  'org.xml.',
  'org.w3c.',
  'org.ietf.',

  // Spring ecosystem
  'org.springframework.',
  'org.springdoc.',
  'org.aopalliance.',

  // Servlet containers & HTTP servers
  'org.apache.catalina.',
  'org.apache.tomcat.',
  'org.apache.coyote.',
  'org.apache.jasper.',
  'org.apache.el.',
  'org.eclipse.jetty.',
  'io.undertow.',
  'io.netty.',
  'org.xnio.',

  // Reactive & Kotlin stdlib/coroutines
  'reactor.core.',
  'reactor.netty.',
  'reactor.ipc.',
  'reactor.util.',
  'io.reactivex.',
  'kotlin.coroutines.',
  'kotlinx.coroutines.',
  'kotlin.jvm.',
  'kotlin.reflect.',
  'kotlin.collections.',
  'kotlin.sequences.',

  // ORM, JDBC, NoSQL, Caching, Connection Pools, Migrations
  'org.hibernate.',
  'org.eclipse.persistence.',
  'org.jboss.logging.',
  'org.postgresql.',
  'com.mysql.',
  'org.mariadb.',
  'oracle.jdbc.',
  'com.oracle.',
  'com.microsoft.sqlserver.',
  'org.h2.',
  'io.r2dbc.',
  'io.lettuce.',
  'org.redisson.',
  'org.mongodb.',
  'org.elasticsearch.',
  'co.elastic.',
  'com.zaxxer.hikari.',
  'org.apache.commons.dbcp',
  'org.jooq.',
  'org.mybatis.',
  'org.flywaydb.',
  'liquibase.',

  // HTTP clients, Resilience, Cloud, Bytecode proxies, Serialization, Logging, Utilities
  'org.springframework.cloud.',
  'feign.',
  'io.github.resilience4j.',
  'org.apache.http.',
  'org.apache.hc.',
  'okhttp3.',
  'okio.',
  'io.swagger.',
  'org.glassfish.',
  'com.ctc.wstx.',
  'org.codehaus.',
  'groovy.',
  'com.fasterxml.jackson.',
  'com.google.gson.',
  'net.bytebuddy.',
  'org.javassist.',
  'net.sf.cglib.',
  'org.objectweb.asm.',
  'ch.qos.logback.',
  'org.apache.logging.',
  'org.slf4j.',
  'org.apache.commons.',
  'com.google.common.',

  // Quarkus, Micronaut, Vert.x, gRPC, Messaging, Scheduling, Observability
  'io.quarkus.',
  'io.micronaut.',
  'io.vertx.',
  'io.grpc.',
  'org.apache.kafka.',
  'org.apache.camel.',
  'org.quartz.',
  'io.micrometer.',
  'io.opentelemetry.',

  // Testing & Build runners
  'org.junit.',
  'junit.',
  'org.mockito.',
  'org.assertj.',
  'org.gradle.',
  'worker.org.gradle.',
  'org.apache.maven.',
];

export interface CriticalBoundaryRule {
  pattern: RegExp;
  label: string;
}

/**
 * Framework frames that represent semantically important architectural
 * boundaries (transactions, security filters, MVC dispatch, listeners, etc.).
 * Preserved when keepCriticalBoundaries is enabled.
 */
export const CRITICAL_BOUNDARIES: readonly CriticalBoundaryRule[] = [
  {
    pattern:
      /org\.springframework\.transaction\.interceptor\.(?:TransactionInterceptor\.invoke|TransactionAspectSupport\.invokeWithinTransaction)$/,
    label: '@Transactional',
  },
  {
    pattern:
      /org\.springframework\.transaction\.support\.AbstractPlatformTransactionManager\.(?:commit|rollback|getTransaction)$/,
    label: 'Transaction',
  },
  {
    pattern:
      /org\.springframework\.security\.(?:web\.FilterChainProxy|web\.access\.intercept\.AuthorizationFilter|web\.access\.ExceptionTranslationFilter|access\.intercept\.aopalliance\.MethodSecurityInterceptor|authorization\.method\.AuthorizationManagerBeforeMethodInterceptor)\./,
    label: 'Spring Security',
  },
  {
    pattern: /org\.springframework\.web\.servlet\.DispatcherServlet\.doDispatch$/,
    label: 'Web MVC',
  },
  {
    pattern:
      /org\.springframework\.web\.(?:method\.support\.InvocableHandlerMethod\.doInvoke|servlet\.mvc\.method\.annotation\.ServletInvocableHandlerMethod\.invokeAndHandle)$/,
    label: 'Controller',
  },
  {
    pattern:
      /(?:org\.springframework\.kafka\.listener\.KafkaMessageListenerContainer|org\.springframework\.amqp\.rabbit\.listener\.AbstractMessageListenerContainer)\./,
    label: 'Message Listener',
  },
  {
    pattern: /org\.springframework\.scheduling\.support\.ScheduledMethodRunnable\./,
    label: '@Scheduled',
  },
  {
    pattern:
      /org\.springframework\.aop\.interceptor\.AsyncExecutionInterceptor\./,
    label: '@Async',
  },
];

export function isFrameworkClass(className: string): boolean {
  const normalized = className.replace(/^\$+/, '');
  for (const prefix of FRAMEWORK_PREFIXES) {
    if (normalized.startsWith(prefix)) {
      return true;
    }
  }
  return false;
}

export function matchCriticalBoundary(
  className: string,
  methodName: string,
): string | undefined {
  const target = `${className}.${methodName}`;
  for (const rule of CRITICAL_BOUNDARIES) {
    if (rule.pattern.test(target)) {
      return rule.label;
    }
  }
  return undefined;
}
