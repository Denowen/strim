// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { mountApp } from '../src/web/app';

function setupDom(): HTMLElement {
  document.body.innerHTML = '';
  localStorage.clear();
  const root = document.createElement('div');
  root.id = 'app';
  document.body.appendChild(root);
  return root;
}

function getToggleInput(labelText: string): HTMLInputElement {
  const labels = Array.from(document.querySelectorAll('label.toggle-chip'));
  const target = labels.find((l) => l.textContent?.includes(labelText));
  if (!target) {
    throw new Error(`Toggle chip not found: ${labelText}`);
  }
  const input = target.querySelector('input[type="checkbox"]');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Checkbox input missing for: ${labelText}`);
  }
  return input;
}

describe('strim web UI', () => {
  beforeEach(() => {
    setupDom();
  });

  it('mounts default Spring Boot JPA sample with metrics and collapsed blocks', () => {
    const root = document.getElementById('app')!;
    mountApp(root);

    expect(root.textContent).toContain('strim');
    expect(root.textContent).toContain('100% Client-Side');
    expect(root.querySelectorAll('button.collapsed-row').length).toBeGreaterThan(0);
    expect(root.textContent).toContain('com.acme.orders');
  });

  it('expands collapsed blocks and respects Strip JAR info inside expanded frames', () => {
    const root = document.getElementById('app')!;
    mountApp(root);

    // Switch to Hibernate + JARs sample
    const sampleBtn = Array.from(root.querySelectorAll('button.sample-btn')).find((b) =>
      b.textContent?.includes('Hibernate + JARs'),
    );
    expect(sampleBtn).toBeTruthy();
    (sampleBtn as HTMLButtonElement).click();

    // Expand first collapsed row (re-query because renderOutputOnly rebuilds DOM nodes)
    const firstCollapsed = root.querySelector('button.collapsed-row') as HTMLButtonElement;
    expect(firstCollapsed).toBeTruthy();
    firstCollapsed.click();
    const expandedRow = root.querySelector('button.collapsed-row') as HTMLButtonElement;
    expect(expandedRow.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(expandedRow);

    const beforeStrip = root.querySelector('.expanded-frames')?.textContent ?? '';
    expect(beforeStrip).toContain('~[');

    // Copy button label updates to show expanded block count
    const copyBtn = root.querySelector('button.btn-primary') as HTMLButtonElement;
    expect(copyBtn.textContent).toContain('+1 expanded');

    // Toggle Strip JAR info ON and confirm expanded frames no longer contain jar suffix
    const stripToggle = getToggleInput('Strip JAR info');
    stripToggle.checked = true;
    stripToggle.dispatchEvent(new Event('change'));

    const afterStrip = root.querySelector('.expanded-frames')?.textContent ?? '';
    expect(afterStrip).not.toContain('~[');
  });

  it('shows secret warning banner on Kotlin + Secrets sample and masks on click', () => {
    const root = document.getElementById('app')!;
    mountApp(root);

    const kotlinBtn = Array.from(root.querySelectorAll('button.sample-btn')).find((b) =>
      b.textContent?.includes('Kotlin + Secrets'),
    );
    expect(kotlinBtn).toBeTruthy();
    (kotlinBtn as HTMLButtonElement).click();

    const banner = root.querySelector('.secret-banner') as HTMLElement;
    expect(banner.classList.contains('hidden')).toBe(false);

    const maskBtn = banner.querySelector('button') as HTMLButtonElement;
    maskBtn.click();

    expect(banner.classList.contains('hidden')).toBe(true);
    expect(root.querySelector('.output-viewer')?.textContent).not.toContain('s3cr3tPassw0rd!');
  });

  it('persists App packages in localStorage across remounts', () => {
    const root1 = document.getElementById('app')!;
    mountApp(root1);

    const pkgInput1 = root1.querySelector('#pkg-input') as HTMLInputElement;
    pkgInput1.value = 'com.mycompany.core';
    pkgInput1.dispatchEvent(new Event('input'));

    // Remount into a fresh root without clearing localStorage
    document.body.innerHTML = '';
    const root2 = document.createElement('div');
    root2.id = 'app';
    document.body.appendChild(root2);
    mountApp(root2);

    const pkgInput2 = root2.querySelector('#pkg-input') as HTMLInputElement;
    expect(pkgInput2.value).toBe('com.mycompany.core');
  });

  it('shows auto-unescaped pill when JSON-escaped trace is pasted', () => {
    const root = document.getElementById('app')!;
    mountApp(root);

    const textarea = root.querySelector('textarea.input-textarea') as HTMLTextAreaElement;
    textarea.value =
      'java.lang.RuntimeException: boom\\n\\tat com.acme.App.go(App.java:1)\\n\\tat java.base/java.lang.Thread.run(Thread.java:1583)\\n\\tat java.base/java.lang.Thread.start(Thread.java:1553)';
    textarea.dispatchEvent(new Event('input'));

    const pill = root.querySelector('.mini-pill') as HTMLElement;
    expect(pill.classList.contains('hidden')).toBe(false);
  });
});
