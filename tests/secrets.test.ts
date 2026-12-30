import { describe, expect, it } from 'vitest';
import { maskSecretsInText, scanSecrets, trimStackTrace } from '../src/core';

describe('secrets detection and masking', () => {
  it('returns no matches for clean stack traces', () => {
    const clean = [
      'java.lang.NullPointerException: order is null',
      '\tat com.acme.orders.OrderService.process(OrderService.java:55)',
    ].join('\n');
    expect(scanSecrets(clean)).toEqual([]);
    expect(maskSecretsInText(clean)).toBe(clean);
  });

  it('detects and masks JWTs and Bearer tokens', () => {
    const jwt =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIn0.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const text = `Authorization: Bearer ${jwt}`;
    const matches = scanSecrets(text);
    expect(matches.some((m) => m.type === 'jwt')).toBe(true);

    const masked = maskSecretsInText(text);
    expect(masked).not.toContain(jwt);
    expect(masked).toContain('[REDACTED_JWT]');
  });

  it('detects and masks JDBC URL passwords and query passwords', () => {
    const text = [
      'url=jdbc:postgresql://admin:Sup3rS3cret!@db.internal:5432/orders',
      'url2=jdbc:mysql://host:3306/app?user=root&password=MyDbPassword123',
    ].join('\n');
    const matches = scanSecrets(text);
    expect(matches.filter((m) => m.type === 'jdbc-password')).toHaveLength(2);

    const masked = maskSecretsInText(text);
    expect(masked).not.toContain('Sup3rS3cret!');
    expect(masked).not.toContain('MyDbPassword123');
    expect(masked).toContain('[REDACTED_PASSWORD]');
  });

  it('detects and masks AWS keys, GitHub tokens, sk- API keys, and key=value secrets', () => {
    const text = [
      'aws=AKIAIOSFODNN7EXAMPLE',
      'gh=ghp_1234567890abcdefghijklmnop',
      'openai=sk-proj-1234567890abcdefghijklmnop',
      'password=winter2026!',
    ].join('\n');
    const matches = scanSecrets(text);
    expect(matches.length).toBeGreaterThanOrEqual(4);

    const masked = maskSecretsInText(text);
    expect(masked).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(masked).not.toContain('ghp_1234567890abcdefghijklmnop');
    expect(masked).not.toContain('sk-proj-1234567890abcdefghijklmnop');
    expect(masked).not.toContain('winter2026!');
  });

  it('reports secrets on trimStackTrace and masks only when maskSecrets is true', () => {
    const trace = [
      'java.lang.RuntimeException: login failed password=topsecretvalue',
      '\tat com.acme.AuthService.login(AuthService.java:18)',
    ].join('\n');

    const unmasked = trimStackTrace(trace, { maskSecrets: false });
    expect(unmasked.secrets.length).toBeGreaterThan(0);
    expect(unmasked.plainOutput).toContain('topsecretvalue');

    const masked = trimStackTrace(trace, { maskSecrets: true });
    expect(masked.secrets.length).toBeGreaterThan(0);
    expect(masked.plainOutput).not.toContain('topsecretvalue');
    expect(masked.plainOutput).toContain('[REDACTED]');
  });

  it('ignores placeholder values like password=null, secret=true, ****, and ${ENV_VAR}', () => {
    const trace = [
      'java.lang.IllegalArgumentException: password=null secret=true api_key=**** pwd=${DB_PASS} token=<redacted>',
      '\tat com.acme.AuthService.validate(AuthService.java:24)',
    ].join('\n');

    expect(scanSecrets(trace)).toEqual([]);
    expect(maskSecretsInText(trace)).toBe(trace);
  });
});
