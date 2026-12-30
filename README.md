# strim

**Java / Spring Boot stack trace noise collapser** — 100% client-side web app & zero-dependency CLI.

[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-0ea5e9.svg)](https://denowen.github.io/strim/)
[![CI](https://github.com/Denowen/strim/actions/workflows/ci.yml/badge.svg)](https://github.com/Denowen/strim/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen.svg)](#)

**[Try it live → https://denowen.github.io/strim/](https://denowen.github.io/strim/)**

Paste a 380-line Spring Boot stack trace into Slack, Jira, GitHub Issues, or an AI chat and ~90% of it is `org.springframework.*`, `jdk.internal.*`, `org.apache.catalina.*`, `org.hibernate.*`, and `reactor.core.*` noise.

**strim** parses the full exception chain, auto-detects your application package, collapses framework noise into clickable summaries, keeps critical architectural boundaries (`@Transactional`, Spring Security, Web MVC), warns about leaked secrets, and shows exact line & estimated LLM token savings.

> **Privacy first:** The web app runs 100% in your browser with zero network requests. Your logs never leave your machine.

---

## Before & After

**Before** (`380+ lines`, thousands of tokens of Spring / Tomcat / Hibernate / HikariCP / PostgreSQL noise):

```java
org.springframework.dao.DataIntegrityViolationException: could not execute statement [...]
    at org.springframework.orm.jpa.vendor.HibernateJpaDialect.convertHibernateAccessException(...)
    at org.springframework.orm.jpa.vendor.HibernateJpaDialect.translateExceptionIfPossible(...)
    ... 140 more framework frames ...
    at com.acme.orders.infrastructure.OrderPersistenceAdapter.saveOrder(OrderPersistenceAdapter.java:54)
    at com.acme.orders.application.OrderService.createOrder(OrderService.java:92)
    ... 180 more framework frames ...
```

**After** (~24 lines, **~90%+ fewer lines & estimated LLM tokens**):

```java
org.springframework.dao.DataIntegrityViolationException: could not execute statement [...]
    [... 11 framework frames hidden (org.springframework.orm, org.springframework.aop) ...]
    at com.acme.orders.infrastructure.OrderPersistenceAdapter.saveOrder(OrderPersistenceAdapter.java:54)
    at com.acme.orders.application.OrderService.createOrder(OrderService.java:92)
    [... 5 framework frames hidden (org.springframework.aop, jdk.internal.reflect) ...]
    at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:380)
    [... 3 framework frames hidden (org.springframework.aop, org.springframework.transaction) ...]
    at com.acme.orders.application.OrderService$$SpringCGLIB$$0.createOrder(<generated>)
    at com.acme.orders.api.OrderController.placeOrder(OrderController.java:68)
    ...
Caused by: org.postgresql.util.PSQLException: ERROR: duplicate key value violates unique constraint "uk_orders_idempotency_key"
    [... 75 framework frames hidden (org.hibernate.engine, org.postgresql) ...]
    ... 114 more
```

---

## Features

- **Auto-detects app packages** (including country SLDs like `tr.com.acme` / `co.uk.acme`), or pass explicit prefixes (`com.acme.`).
- **Collapses framework noise** across JDK, Spring Boot, Spring Security, Tomcat/Jetty/Undertow, Netty, Hibernate, HikariCP, JDBC drivers, Project Reactor, Kotlin coroutines, Quarkus, Micronaut, Jackson, JUnit, Mockito, and more.
- **Preserves `Caused by:`, `Suppressed:`, and Reactor `|_` operator checkpoints** without losing chain structure.
- **Root Cause First mode** moves the deepest `Caused by:` to the top as `[ROOT CAUSE]`, keeping any `Suppressed:` blocks attached to their owning exception.
- **Critical boundary preservation** optionally keeps `@Transactional`, Spring Security filter, `DispatcherServlet`, `@Scheduled`, `@Async`, and Kafka/Rabbit listener entry points visible (deduplicated per noise block).
- **Auto-unescapes JSON / Logstash logs** containing literal `\n` / `\t` sequences (JSON strings, structured log objects, or raw escaped fields).
- **Interactive web UI** with click-to-expand collapsed blocks (automatically included when copying), one-click **Download** (`.txt`/`.md`), remembered preferences in `localStorage`, drag-and-drop `.log`/`.txt` support, dark/light theme, live token/line/byte savings, and formatting for **Plain**, **Markdown**, **Slack**, and **Jira**.
- **Built-in secret scanner & masker** flags JWTs, Bearer/Basic auth headers, JDBC URL passwords, AWS keys, GitHub tokens, `sk-...` API keys, and `password=` values — and redacts them in one click (or with `--mask-secrets`).
- **Shared zero-dependency core** powering the static SPA, the Node.js CLI, and a programmatic TypeScript/ESM API.

---

## CLI Usage

Install from source and link globally *(npm package publishing is planned)*:

```bash
git clone https://github.com/Denowen/strim.git
cd strim
npm ci && npm run build && npm link
```

Then pipe stack traces or pass a log file directly:

```bash
# Pipe from clipboard (macOS)
pbpaste | strim | pbcopy

# Pipe from clipboard (Windows PowerShell)
Get-Clipboard | strim | Set-Clipboard

# Read from a file with root cause first, markdown output, and stats on stderr
strim server.log --root-first --format markdown --stats

# Focus on specific package(s) and mask detected secrets
strim app.log -p com.acme,io.shared -m
```

### CLI Options

| Flag | Description |
| --- | --- |
| `-p, --package <prefix>` | App package prefix to keep (repeatable or comma-separated) |
| `-r, --root-first` | Show deepest `Caused by:` root cause first |
| `-B, --no-boundaries` | Also collapse critical `@Transactional` / Security boundary frames |
| `-f, --format <fmt>` | Output format: `plain` \| `markdown` \| `slack` \| `jira` (default: `plain`) |
| `-m, --mask-secrets` | Redact JWTs, Bearer tokens, JDBC passwords, and API keys |
| `--strip-jars` | Strip Logback/Log4j trailing jar metadata (`~[jar:ver]`) |
| `--min-collapse <n>` | Minimum consecutive framework frames to collapse (default: `2`) |
| `--no-hints` | Omit top hidden package names from collapsed summaries |
| `--no-unescape` | Disable automatic JSON/`\n` stack trace unescaping |
| `-s, --stats` | Print savings and detected packages to `stderr` (keeps `stdout` pipe-safe) |
| `-v, --version` | Print version and exit |
| `-h, --help` | Print help message |

---

## Programmatic API

```ts
import { trimStackTrace } from 'strim';

const result = trimStackTrace(rawLog, {
  appPackages: ['com.acme.orders'],
  rootCauseFirst: true,
  keepCriticalBoundaries: true,
  maskSecrets: true,
  format: 'markdown',
});

console.log(result.output);
console.log(result.stats);
// { originalLines, trimmedLines, lineSavingsPct, originalTokens, trimmedTokens, tokenSavingsPct, ... }
```

---

## Development

```bash
npm install
npm run dev        # Start local Vite dev server
npm test           # Run Vitest unit suite
npm run typecheck  # Type-check src/ and tests/
npm run build      # Build dist-web/ (SPA), dist/cli.js, and dist/core/
```

---

## Contributing

Contributions are welcome — especially new framework package prefixes and real-world Spring/Quarkus/Micronaut/Reactor/Kotlin stack trace fixtures. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) © 2026 Denowen
