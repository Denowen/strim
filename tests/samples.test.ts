import { describe, expect, it } from 'vitest';
import { trimStackTrace } from '../src/core';
import { TRACE_SAMPLES } from '../src/web/samples';

describe('built-in web samples', () => {
  it('provides 4 realistic samples that all parse cleanly', () => {
    expect(TRACE_SAMPLES).toHaveLength(4);
    for (const sample of TRACE_SAMPLES) {
      const result = trimStackTrace(sample.content);
      expect(result.hasStackTrace).toBe(true);
      expect(result.stats.hiddenFrames).toBeGreaterThan(0);
      expect(result.stats.trimmedLines).toBeLessThan(result.stats.originalLines);
      expect(result.stats.tokenSavingsPct).toBeGreaterThan(0);
    }
  });

  it('default Spring Boot JPA sample has >=350 lines and >=85% line & token reduction', () => {
    const defaultSample = TRACE_SAMPLES[0];
    const result = trimStackTrace(defaultSample.content);
    expect(result.stats.originalLines).toBeGreaterThanOrEqual(350);
    expect(result.stats.lineSavingsPct).toBeGreaterThanOrEqual(85);
    expect(result.stats.tokenSavingsPct).toBeGreaterThanOrEqual(85);
    expect(result.detectedPackages).toContain('com.acme.orders');
    expect(result.plainOutput).toContain('OrderService.createOrder');
    expect(result.plainOutput).toContain('OrderController.placeOrder');
    expect(result.plainOutput).toContain('PSQLException');
  });

  it('WebFlux sample keeps Reactor |_ operator checkpoints visible', () => {
    const sample = TRACE_SAMPLES.find((s) => s.id === 'webflux-reactor')!;
    const result = trimStackTrace(sample.content);
    expect(result.plainOutput).toContain('|_ Mono.flatMap');
    expect(result.plainOutput).toContain('PaymentClient.charge');
    expect(result.detectedPackages).toContain('com.acme.checkout');
  });

  it('Kotlin + Secrets sample triggers secret detection and masks cleanly', () => {
    const sample = TRACE_SAMPLES.find((s) => s.id === 'kotlin-secrets')!;
    const result = trimStackTrace(sample.content, { maskSecrets: true });
    expect(result.secrets.length).toBeGreaterThanOrEqual(2);
    expect(result.plainOutput).not.toContain('s3cr3tPassw0rd!');
    expect(result.plainOutput).not.toContain('eyJhbGciOiJIUzI1NiIs');
  });
});
