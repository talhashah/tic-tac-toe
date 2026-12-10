// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/components/App';
import { THEME_STORAGE_KEY } from '../src/theme';

const html = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  html.removeAttribute('data-theme');
});

afterEach(() => {
  vi.restoreAllMocks();
});

function themeSwitch() {
  return screen.getByRole('switch', { name: 'Dark theme' });
}

describe('theme toggle (F12, AC7, N12)', () => {
  it('starts Light and does not write storage on first load', () => {
    render(<App />);
    expect(html.dataset.theme).toBe('light');
    expect(themeSwitch()).toHaveAttribute('aria-checked', 'false');
    expect(themeSwitch()).toHaveTextContent('Off');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it('switches to Dark from the keyboard and saves the choice', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();
    expect(themeSwitch()).toHaveFocus();
    await user.keyboard(' ');

    expect(html.dataset.theme).toBe('dark');
    expect(themeSwitch()).toHaveAttribute('aria-checked', 'true');
    expect(themeSwitch()).toHaveTextContent('On');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.keyboard('{Enter}');
    expect(html.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('keeps Dark after a reload (remount)', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.click(themeSwitch());
    first.unmount();
    html.removeAttribute('data-theme');

    render(<App />);
    expect(html.dataset.theme).toBe('dark');
    expect(themeSwitch()).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps Light after toggling back and reloading', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.click(themeSwitch());
    await user.click(themeSwitch());
    first.unmount();

    render(<App />);
    expect(html.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('treats an unexpected stored value as Light', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    render(<App />);
    expect(html.dataset.theme).toBe('light');
  });

  it('falls back to Light, and still toggles, when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const user = userEvent.setup();
    render(<App />);
    expect(html.dataset.theme).toBe('light');

    await user.click(themeSwitch());
    expect(html.dataset.theme).toBe('dark');
  });
});

describe('public/theme-init.js (no flash of the wrong theme)', () => {
  async function runInitScript() {
    vi.resetModules();
    // @ts-expect-error: plain JS file with no type declarations
    await import('../public/theme-init.js');
  }

  it('applies Dark before React renders when Dark was saved', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    await runInitScript();
    expect(html.dataset.theme).toBe('dark');
  });

  it('leaves the default (Light) when nothing was saved', async () => {
    await runInitScript();
    expect(html.hasAttribute('data-theme')).toBe(false);
  });

  it('does not throw when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    await expect(runInitScript()).resolves.toBeUndefined();
    expect(html.hasAttribute('data-theme')).toBe(false);
  });
});
