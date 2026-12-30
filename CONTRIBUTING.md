# Contributing to strim

Thanks for your interest in contributing to **strim**!

## Common Ways to Contribute

1. **Add framework prefixes**: Open `src/core/patterns.ts` and add missing JVM/framework prefixes to `FRAMEWORK_PREFIXES` (keep entries grouped and ending with a trailing dot).
2. **Improve critical boundary rules**: Add high-signal Spring/Quarkus/Micronaut entry points to `CRITICAL_BOUNDARIES` in `src/core/patterns.ts`.
3. **Fix parser edge cases**: Add a failing test in `tests/parser.test.ts` (sanitized of any real credentials or customer identifiers) and fix the state machine in `src/core/parser.ts`.
4. **Add secret masking rules**: Extend `SECRET_PATTERNS` in `src/core/secrets.ts` with tests in `tests/secrets.test.ts`.

## Local Workflow

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Guidelines

- Keep **zero runtime dependencies** in `package.json`.
- Never include real secrets, tokens, or internal customer hostnames in samples or test fixtures.
- Ensure `npm run typecheck`, `npm test`, and `npm run build` all pass before opening a pull request.
